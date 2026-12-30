import { NextResponse, type NextRequest } from "next/server";
import { checkSlidingWindowLimit, getClientSourceKey, isBotOrMaliciousCrawler } from "@/lib/rate-limit";

// Cookie name for admin session
const ADMIN_SESSION_COOKIE = "hm_admin_session";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Fast Bot Defense at the edge: Block known scanners & aggressive AI scrapers.
  // Allow empty User-Agent only on machine health/cron endpoints so uptime monitors can probe.
  const userAgent = req.headers.get("user-agent");
  const isMachineEndpoint = pathname === "/api/health" || pathname.startsWith("/api/cron/");
  const isEmptyUa = !userAgent || userAgent.trim().length === 0;
  if (!(isMachineEndpoint && isEmptyUa) && isBotOrMaliciousCrawler(userAgent)) {
    return new NextResponse(
      JSON.stringify({
        type: "https://hephzibahmedia.com/problems/bot_forbidden",
        title: "Automated scanner blocked",
        status: 403,
        detail: "Access denied by security bot defense policy.",
      }),
      {
        status: 403,
        headers: {
          "content-type": "application/problem+json",
          "x-bot-blocked": "true",
        },
      }
    );
  }

  // 2. Fast-Exit for Admin Pages & APIs without running Server Components or DB queries:
  const sessionCookie = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (pathname.startsWith("/admin") && pathname !== "/admin/sign-in") {
    if (!sessionCookie) {
      const signInUrl = new URL("/admin/sign-in", req.url);
      signInUrl.searchParams.set("returnTo", pathname);
      return NextResponse.redirect(signInUrl);
    }
  }

  if (
    pathname.startsWith("/api/admin/") &&
    pathname !== "/api/admin/auth/sign-in" &&
    pathname !== "/api/admin/auth/sign-out"
  ) {
    const hasBearerOnMetrics =
      (pathname === "/api/admin/metrics" || pathname === "/api/admin/telemetry") &&
      (req.headers.get("authorization") ?? "").toLowerCase().startsWith("bearer ");
    if (!sessionCookie && !hasBearerOnMetrics) {
      return new NextResponse(
        JSON.stringify({
          type: "https://hephzibahmedia.com/problems/unauthorized",
          title: "Sign in required",
          status: 401,
          code: "unauthorized",
          detail: "Please sign in to the admin desk.",
        }),
        {
          status: 401,
          headers: {
            "content-type": "application/problem+json",
            "cache-control": "no-store",
          },
        }
      );
    }
  }

  // 2b. CSRF Origin / Sec-Fetch-Site defense-in-depth on cookie-authenticated admin mutations
  if (
    pathname.startsWith("/api/admin/") &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(req.method.toUpperCase())
  ) {
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
      return new NextResponse(
        JSON.stringify({
          type: "https://hephzibahmedia.com/problems/csrf_forbidden",
          title: "Cross-site request blocked",
          status: 403,
          code: "csrf_forbidden",
          detail: "Cross-origin state-changing requests are not permitted.",
        }),
        {
          status: 403,
          headers: {
            "content-type": "application/problem+json",
            "cache-control": "no-store",
          },
        }
      );
    }
    const origin = req.headers.get("origin");
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        const reqHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
        if (reqHost && originHost !== reqHost) {
          return new NextResponse(
            JSON.stringify({
              type: "https://hephzibahmedia.com/problems/csrf_forbidden",
              title: "Cross-site request blocked",
              status: 403,
              code: "csrf_forbidden",
              detail: "Request origin does not match host.",
            }),
            {
              status: 403,
              headers: {
                "content-type": "application/problem+json",
                "cache-control": "no-store",
              },
            }
          );
        }
      } catch {
        // Ignore malformed origin header if not parseable
      }
    }

    // 2c. Unified rate limit across all 26 mutating admin endpoints (stricter per-route limits also apply)
    const sourceKey = getClientSourceKey(req.headers);
    const adminMutationLimit = checkSlidingWindowLimit(`admin-mut:${sourceKey}`, 60, 60_000);
    if (!adminMutationLimit.allowed) {
      return new NextResponse(
        JSON.stringify({
          type: "https://hephzibahmedia.com/problems/rate_limited",
          title: "Too many admin requests",
          status: 429,
          code: "rate_limited",
          detail: "Please slow down and retry in a moment.",
        }),
        {
          status: 429,
          headers: {
            "content-type": "application/problem+json",
            "cache-control": "no-store",
            "retry-after": String(adminMutationLimit.retryAfterSeconds),
          },
        }
      );
    }
  }

  // 3. Forward request with consistent security headers
  const response = NextResponse.next();

  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  if (pathname.startsWith("/booking/status/")) {
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store, max-age=0");
  } else {
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Restrict middleware strictly to authenticated admin pages, APIs, and
     * token-gated booking status pages so public ISR pages hit Edge CDN with
     * zero middleware invocations. Static security headers live in next.config.ts.
     */
    "/admin/:path*",
    "/api/:path*",
    "/booking/status/:path*",
  ],
};
