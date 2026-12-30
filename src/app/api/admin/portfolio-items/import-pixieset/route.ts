import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { toProblemResponse } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { protectEndpoint } from "@/lib/rate-limit";
import { withApiTelemetry } from "@/lib/telemetry";
import { generateRequestId } from "@/lib/tokens";
import { importPixiesetGallery } from "@/modules/portfolio/pixieset";

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("POST", "/api/admin/portfolio-items/import-pixieset", async () => {
    try {
      const admin = await requireAdmin("content");
      protectEndpoint(req, {
        keyPrefix: "admin-pixieset-import:5m",
        maxRequests: 10,
        windowMs: 5 * 60_000,
      });

      const body = await readJsonBody(req);
      const result = await importPixiesetGallery(admin, body);

      revalidatePath("/");
      revalidatePath("/portfolio");
      revalidatePath(`/portfolio/${result.item.slug}`);

      return NextResponse.json(result, {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      });
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}
