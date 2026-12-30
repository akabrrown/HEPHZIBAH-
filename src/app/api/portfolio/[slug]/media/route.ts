import { NextRequest, NextResponse } from "next/server";
import { ProblemError, toProblemResponse } from "@/lib/errors";
import { protectEndpoint } from "@/lib/rate-limit";
import { withApiTelemetry } from "@/lib/telemetry";
import { generateRequestId } from "@/lib/tokens";
import { getPublicPortfolioMediaPage } from "@/modules/portfolio/service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const requestId = generateRequestId();
  return withApiTelemetry("GET", "/api/portfolio/[slug]/media", async () => {
    try {
      protectEndpoint(req, {
        keyPrefix: "public-portfolio-media:1m",
        maxRequests: 120,
        windowMs: 60_000,
      });

      const { slug } = await context.params;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
        throw new ProblemError(400, "invalid_slug", "Invalid collection slug", "Check the portfolio URL.");
      }

      const rawOffset = Number(req.nextUrl.searchParams.get("offset") ?? "0");
      const rawLimit = Number(req.nextUrl.searchParams.get("limit") ?? "36");
      const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.trunc(rawOffset) : 0;
      const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 60) : 36;

      const page = await getPublicPortfolioMediaPage(slug, offset, limit);
      if (!page) {
        throw new ProblemError(404, "not_found", "Collection not found", "No published collection matches that slug.");
      }

      return NextResponse.json(
        {
          assets: page.assets,
          totalCount: page.totalCount,
          hasMore: offset + page.assets.length < page.totalCount,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
          },
        }
      );
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}
