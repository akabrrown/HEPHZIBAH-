import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { dedupeRequest, hashDedupePayload } from "@/lib/dedupe";
import { toProblemResponse } from "@/lib/errors";
import { readJsonBody } from "@/lib/http";
import { protectEndpoint } from "@/lib/rate-limit";
import { withApiTelemetry } from "@/lib/telemetry";
import { generateRequestId } from "@/lib/tokens";
import { createTeamAdmin, listTeamAdmins, updateTeamAdmin } from "@/modules/admin/service";

export async function GET(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("GET", "/api/admin/team", async () => {
    try {
      const admin = await requireAdmin("team");
      const members = await listTeamAdmins(admin);
      return NextResponse.json({ members }, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("POST", "/api/admin/team", async () => {
    try {
      const admin = await requireAdmin("team");
      protectEndpoint(req, {
        keyPrefix: `admin-team-create:${admin.adminId}`,
        maxRequests: 20,
        windowMs: 60_000,
      });
      const body = await readJsonBody(req);
      const created = await dedupeRequest(
        `admin-team-create:${admin.adminId}:${hashDedupePayload(body)}`,
        () => createTeamAdmin(admin, body)
      );
      return NextResponse.json(created, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}

export async function PATCH(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("PATCH", "/api/admin/team", async () => {
    try {
      const admin = await requireAdmin("team");
      protectEndpoint(req, {
        keyPrefix: `admin-team-update:${admin.adminId}`,
        maxRequests: 30,
        windowMs: 60_000,
      });
      const body = await readJsonBody(req);
      const updated = await dedupeRequest(
        `admin-team-update:${admin.adminId}:${hashDedupePayload(body)}`,
        () => updateTeamAdmin(admin, body)
      );
      return NextResponse.json(updated, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}
