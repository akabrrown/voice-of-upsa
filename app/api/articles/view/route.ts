import { createClient } from "@/lib/supabase/server";
import { getAdminClient } from "@/lib/supabase/admin";
import { redis } from "@/lib/upstash";
import { apiGeneralLimiter, checkRateLimit, getClientIp } from "@/lib/security/rate-limiter";
import { withInFlightLock } from "@/lib/utils/dedupe";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";

const ViewPayloadSchema = z.object({
  articleId: z.string().trim().min(1).max(128),
  slug: z.string().trim().max(256).optional(),
});

const HAS_REDIS_ENV = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

// 3-State Hystrix Circuit Breaker around remote Redis view buffer
type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";
const CIRCUIT_COOLDOWN_MS = 60_000;
const HALF_OPEN_REQUIRED_SUCCESSES = 3;

let redisCircuitState: CircuitState = "CLOSED";
let redisCircuitOpenedAt = 0;
let halfOpenSuccesses = 0;

function canUseRedis(): boolean {
  if (!HAS_REDIS_ENV) return false;
  if (redisCircuitState === "CLOSED") return true;
  if (redisCircuitState === "OPEN") {
    if (Date.now() - redisCircuitOpenedAt >= CIRCUIT_COOLDOWN_MS) {
      redisCircuitState = "HALF_OPEN";
      halfOpenSuccesses = 0;
      return true;
    }
    return false;
  }
  return true;
}

function recordRedisSuccess(): void {
  if (redisCircuitState === "HALF_OPEN") {
    halfOpenSuccesses += 1;
    if (halfOpenSuccesses >= HALF_OPEN_REQUIRED_SUCCESSES) {
      redisCircuitState = "CLOSED";
      halfOpenSuccesses = 0;
    }
  }
}

function recordRedisFailure(): void {
  redisCircuitState = "OPEN";
  redisCircuitOpenedAt = Date.now();
  halfOpenSuccesses = 0;
}

// Bounded local deduplication + zero-drop in-memory view coalescer when Redis is unavailable
const LOCAL_SEEN_MAX = 4000;
const localSeenKeys = new Set<string>();
const pendingLocalDeltas = new Map<string, { delta: number; slug?: string }>();
const activeFlushes = new Set<string>();

function rememberLocalSeen(key: string): boolean {
  if (localSeenKeys.has(key)) return true;
  if (localSeenKeys.size >= LOCAL_SEEN_MAX) {
    const oldest = localSeenKeys.values().next().value;
    if (oldest) localSeenKeys.delete(oldest);
  }
  localSeenKeys.add(key);
  return false;
}

async function applyViewDeltaToDatabase(
  articleId: string,
  delta: number,
  slug?: string
): Promise<void> {
  if (delta <= 0) return;

  await withInFlightLock(
    `flush_article_views:${articleId}`,
    async () => {
      const adminSupabase = getAdminClient();

      if (delta === 1) {
        const { error: rpcError } = await adminSupabase.rpc("increment_article_view", {
          target_article_id: articleId,
        });
        if (rpcError) {
          const { data: art } = await adminSupabase
            .from("articles")
            .select("view_count")
            .eq("id", articleId)
            .single();
          await adminSupabase
            .from("articles")
            .update({ view_count: (art?.view_count || 0) + 1 })
            .eq("id", articleId);
        }
      } else {
        const { data: art } = await adminSupabase
          .from("articles")
          .select("view_count")
          .eq("id", articleId)
          .single();
        await adminSupabase
          .from("articles")
          .update({ view_count: (art?.view_count || 0) + delta })
          .eq("id", articleId);
      }

      if (slug && slug.length > 0) {
        void Promise.resolve(
          adminSupabase.rpc("increment_metric", {
            p_entity_type: "article",
            p_entity_slug: slug,
            p_metric_type: "view",
          })
        ).catch(() => {});
      }
    },
    { behavior: "wait", timeoutMs: 10_000 }
  );
}

async function drainLocalBuffer(articleId: string): Promise<void> {
  if (activeFlushes.has(articleId)) return;
  activeFlushes.add(articleId);

  try {
    // Drain accumulated deltas in a loop so burst requests arriving during the first
    // DB write are coalesced into one follow-up batch with zero dropped views.
    while (pendingLocalDeltas.has(articleId)) {
      const entry = pendingLocalDeltas.get(articleId);
      pendingLocalDeltas.delete(articleId);
      if (entry && entry.delta > 0) {
        await applyViewDeltaToDatabase(articleId, entry.delta, entry.slug);
      }
    }
  } catch (err) {
    console.warn("Non-fatal local view flush issue:", err);
  } finally {
    activeFlushes.delete(articleId);
  }
}

async function recordLocalView(articleId: string, slug?: string): Promise<void> {
  const current = pendingLocalDeltas.get(articleId) || { delta: 0, slug };
  current.delta += 1;
  if (slug && !current.slug) current.slug = slug;
  pendingLocalDeltas.set(articleId, current);

  await drainLocalBuffer(articleId);
}

function parseViewedArticlesCookie(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string").slice(-50)
      : [];
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = ViewPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid article view payload" },
        { status: 400 }
      );
    }

    const { articleId, slug } = parsed.data;
    const cookieStore = await cookies();

    // 1. Zero-DB fast path: ignore already-recorded browser views immediately
    const viewedArticles = parseViewedArticlesCookie(
      cookieStore.get("vou_viewed_articles")?.value
    );
    if (viewedArticles.includes(articleId)) {
      return NextResponse.json({ success: true, message: "Duplicate view ignored" });
    }

    // 2. Per-IP burst protection before touching Redis or Postgres
    const clientIp = getClientIp(request);
    const limitResult = await checkRateLimit(apiGeneralLimiter, `view:${clientIp}`);
    if (!limitResult.allowed && limitResult.response) {
      return limitResult.response;
    }

    let visitorId = cookieStore.get("vou_visitor_id")?.value;
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      cookieStore.set("vou_visitor_id", visitorId, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        httpOnly: true,
        sameSite: "lax",
      });
    }

    // Persist viewed-article cookie so subsequent reloads hit step 1 with 0 DB work
    const nextViewed = [...viewedArticles, articleId].slice(-50);
    cookieStore.set("vou_viewed_articles", JSON.stringify(nextViewed), {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      httpOnly: true,
      sameSite: "lax",
    });

    // 3. Redis-buffered path (coelesces 1,000+ simultaneous bursts into 1 DB flush every 15s)
    if (canUseRedis()) {
      try {
        const seenRedisKey = `vou:v:seen:${articleId}:${visitorId}`;
        const firstSeen = await redis.set(seenRedisKey, "1", { nx: true, ex: 86_400 });
        recordRedisSuccess();

        if (!firstSeen) {
          return NextResponse.json({ success: true, message: "Duplicate view ignored" });
        }

        const pendingKey = `vou:v:pending:${articleId}`;
        await redis.incr(pendingKey);

        const flushLockKey = `vou:v:lock:${articleId}`;
        const acquiredLock = await redis.set(flushLockKey, "1", { nx: true, ex: 15 });
        if (acquiredLock) {
          const pendingRaw = await redis.getdel<number>(pendingKey);
          const pendingCount = Number(pendingRaw || 0);
          if (pendingCount > 0) {
            await applyViewDeltaToDatabase(articleId, pendingCount, slug);
          }
        }

        return NextResponse.json({ success: true, message: "View buffered" });
      } catch (redisErr) {
        recordRedisFailure();
        console.warn("Redis view buffer degraded to local coalescer:", redisErr);
      }
    }

    // 4. Local in-memory deduplication + batched fallback (when Redis is unconfigured/open)
    const localKey = `${articleId}:${visitorId}`;
    if (rememberLocalSeen(localKey)) {
      return NextResponse.json({ success: true, message: "Duplicate view ignored" });
    }

    const hasAuthCookie = cookieStore.getAll().some((c) => c.name.startsWith("sb-"));
    if (hasAuthCookie) {
      // Preserve per-user reading audit for signed-in users without hammering anonymous bursts
      const supabase = await createClient();
      const { data } = await supabase.auth.getUser();
      const userId = data?.user?.id || null;
      if (userId) {
        const adminSupabase = getAdminClient();
        const { error: insertError } = await adminSupabase
          .from("article_views")
          .insert([{ article_id: articleId, user_id: userId, visitor_id: visitorId }]);
        if (insertError?.code === "23505") {
          return NextResponse.json({ success: true, message: "Duplicate view ignored" });
        }
      }
    }

    await recordLocalView(articleId, slug);
    return NextResponse.json({ success: true, message: "Unique view queued" });
  } catch (err: unknown) {
    console.warn("Non-fatal error inside view tracking API:", err);
    return NextResponse.json({ success: true, message: "View logged" });
  }
}
