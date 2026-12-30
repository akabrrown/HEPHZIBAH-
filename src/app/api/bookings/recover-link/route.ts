import { NextRequest, NextResponse } from "next/server";
import { toProblemResponse } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { protectEndpoint } from "@/lib/rate-limit";
import { withApiTelemetry } from "@/lib/telemetry";
import { generateRequestId } from "@/lib/tokens";
import { recoverClientBookingLink } from "@/modules/booking/service";

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("POST", "/api/bookings/recover-link", async () => {
    try {
      protectEndpoint(req, {
        keyPrefix: "booking-recover-link",
        maxRequests: 5,
        windowMs: 15 * 60_000,
        customMessage: "Too many link requests. Please wait a few minutes or message us on WhatsApp.",
      });

      const body = await readJsonBody(req);
      await recoverClientBookingLink(body);

      return NextResponse.json(
        {
          ok: true,
          message:
            "If that booking reference and email match our records, a fresh private status and gallery download link has been sent to your inbox.",
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}
