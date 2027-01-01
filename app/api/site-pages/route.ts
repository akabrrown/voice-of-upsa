import { NextResponse } from "next/server";
import { getPublicClient } from "@/lib/supabase/admin";
import { DEFAULT_SITE_PAGES, mergeWithDefaults } from "@/lib/site-pages";

export const revalidate = 300;

/**
 * Edge-cached public navigation/feature flag endpoint.
 * Replaces per-visitor browser Supabase queries and Realtime WebSockets so
 * thousands of concurrent visitors share one cached CDN response.
 */
export async function GET() {
  try {
    const supabase = getPublicClient();
    const { data, error } = await supabase
      .from("site_pages")
      .select("*")
      .order("sort_order", { ascending: true });

    const pages = !error && data ? mergeWithDefaults(data) : DEFAULT_SITE_PAGES;

    return NextResponse.json(
      { success: true, pages },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { success: true, pages: DEFAULT_SITE_PAGES },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  }
}
