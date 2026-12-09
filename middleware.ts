import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { aj } from "@/lib/arcjet";

/**
 * Slim Zero-Cost CPU Middleware
 * Runs ONLY on authenticated routes, auth pages, and mutating/admin APIs
 * (matched explicitly via config.matcher). Public pages & cached GET APIs bypass
 * middleware completely so they execute 0 Lambda/Edge CPU and hit CDN cache directly.
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // 1. Bot & Rate-Limit Firewall only on matched API endpoints (skip read-only public GETs)
  if (
    process.env.ARCJET_KEY &&
    pathname.startsWith("/api") &&
    !pathname.startsWith("/api/upload") &&
    request.method !== "GET"
  ) {
    try {
      const decision = await aj.protect(request);
      if (decision.isDenied()) {
        if (decision.reason.isBot()) {
          return NextResponse.json(
            { success: false, error: "Access denied: automated scraping detected." },
            { status: 403 }
          );
        }
        if (decision.reason.isRateLimit()) {
          return NextResponse.json(
            { success: false, error: "Rate limit exceeded. Please try again shortly." },
            { status: 429 }
          );
        }
        return NextResponse.json(
          { success: false, error: "Access denied by security firewall." },
          { status: 403 }
        );
      }
    } catch (err) {
      console.warn("[Arcjet Middleware] Bypass on check error:", err);
    }
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // 2. Identify routes requiring session authentication
  const isProtectedRoute = pathname.startsWith("/dashboard") || pathname.startsWith("/profile");
  const isAdminApi = pathname.startsWith("/api/admin");
  const isAuthPage = pathname.startsWith("/auth");
  const isExemptAuthPage =
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/auth/update-password");

  const needsAuth = isProtectedRoute || isAdminApi || (isAuthPage && !isExemptAuthPage);

  // Fast-path: Check if any Supabase auth cookies exist in request
  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some((c) => c.name.startsWith("sb-"));

  // 3. Fast Exit for Unauthenticated Visitors (Zero DB/Auth Network Calls)
  if (needsAuth && !hasAuthCookie) {
    if (isProtectedRoute) {
      const redirectUrl = new URL("/auth/login", request.url);
      redirectUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(redirectUrl);
    }
    if (isAdminApi) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Administrator credentials required." },
        { status: 401 }
      );
    }
    if (isAuthPage) {
      return response;
    }
  }

  if (!needsAuth) {
    return response;
  }

  // 4. Authenticate session only when strictly required
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Protected Dashboard / Profile RBAC
  if (isProtectedRoute) {
    if (!user) {
      const redirectUrl = new URL("/auth/login", request.url);
      redirectUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(redirectUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_admin")
      .eq("id", user.id)
      .single();

    const role = profile?.role || "public";
    const isAdmin = role === "admin" || role === "developer" || profile?.is_admin === true;

    if (pathname === "/dashboard") {
      if (isAdmin) {
        return NextResponse.redirect(new URL("/dashboard/admin", request.url));
      }
      if (role === "editor") {
        return NextResponse.redirect(new URL("/dashboard/editor", request.url));
      }
      return NextResponse.redirect(new URL("/", request.url));
    }

    if (pathname.startsWith("/dashboard/admin") && !isAdmin) {
      return NextResponse.redirect(new URL("/dashboard/editor", request.url));
    }

    if (pathname.startsWith("/dashboard/editor") && role === "public") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Protected Admin API routes
  if (isAdminApi) {
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Administrator credentials required." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_admin")
      .eq("id", user.id)
      .single();

    const isAdmin = profile?.role === "admin" || profile?.role === "developer" || profile?.is_admin === true;
    const isStaffAllowed = pathname.startsWith("/api/admin/reviews") && (profile?.role === "editor" || isAdmin);

    if (!isAdmin && !isStaffAllowed) {
      return NextResponse.json(
        { success: false, error: "Forbidden. Administrator role required." },
        { status: 403 }
      );
    }
  }

  // Auth routes redirect if already logged in
  if (isAuthPage && !isExemptAuthPage && user) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/auth/:path*",
    "/api/admin/:path*",
    "/api/confessions/:path*",
    "/api/comments/:path*",
    "/api/search/:path*",
    "/api/newsletter/:path*",
    "/api/contact/:path*",
    "/api/ads/:path*",
    "/api/advertise/:path*",
    "/api/mart/:path*",
    "/api/push/:path*",
    "/api/notifications/:path*",
  ],
};
