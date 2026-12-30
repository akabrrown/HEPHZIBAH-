import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { invalidateCache } from "@/lib/cache";
import { withAdminRole } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { ProblemError, toProblemResponse } from "@/lib/errors";
import { protectEndpoint } from "@/lib/rate-limit";
import { withApiTelemetry } from "@/lib/telemetry";
import { generateRequestId } from "@/lib/tokens";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const VALID_KINDS = new Set(["photography", "videography", "design"]);

function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
    if (brand.includes("avif") || brand.includes("avis")) return "avif";
    if (brand.includes("heic") || brand.includes("heix") || brand.includes("mif1")) return "heic";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("POST", "/api/admin/uploads/discipline-cover", async () => {
    try {
      protectEndpoint(req, {
        keyPrefix: "admin-discipline-cover:5m",
        maxRequests: 25,
        windowMs: 5 * 60_000,
      });

      const admin = await requireAdmin("settings");

      const formData = await req.formData().catch(() => null);
      if (!formData) {
        throw new ProblemError(400, "invalid_form_data", "Invalid upload payload", "Send a multipart/form-data request.");
      }

      const rawKind = String(formData.get("kind") ?? "").trim().toLowerCase();
      if (!VALID_KINDS.has(rawKind)) {
        throw new ProblemError(422, "validation_error", "Invalid discipline", "Discipline must be photography, videography, or design.");
      }

      const file = formData.get("file");
      if (!(file instanceof File) || file.size === 0) {
        throw new ProblemError(422, "missing_file", "No image selected", "Choose an image file to upload.");
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        throw new ProblemError(413, "file_too_large", "Image exceeds 15 MB limit", "Compress the image below 15 MB.");
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = detectImageExtension(buffer);
      if (!ext) {
        throw new ProblemError(422, "unsupported_image", "Unsupported image format", "Upload a JPEG, PNG, WebP, or AVIF image.");
      }

      const env = getServerEnv();
      let imageRef: string | null = null;

      if (
        env.CLOUDINARY_API_KEY &&
        env.CLOUDINARY_API_SECRET &&
        env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
      ) {
        const folder = "hephzibah/disciplines";
        const timestamp = Math.floor(Date.now() / 1000);
        const paramsToSign = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
        const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

        const cloudForm = new FormData();
        cloudForm.append("file", new Blob([buffer], { type: file.type || `image/${ext}` }), `${rawKind}.${ext}`);
        cloudForm.append("api_key", env.CLOUDINARY_API_KEY);
        cloudForm.append("timestamp", String(timestamp));
        cloudForm.append("signature", signature);
        cloudForm.append("folder", folder);

        try {
          const uploadRes = await fetch(
            `https://api.cloudinary.com/v1_1/${env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
            { method: "POST", body: cloudForm, signal: AbortSignal.timeout(25_000) }
          );
          const uploaded = (await uploadRes.json().catch(() => null)) as {
            secure_url?: string;
            public_id?: string;
          } | null;
          if (uploadRes.ok && (uploaded?.secure_url || uploaded?.public_id)) {
            imageRef = uploaded.secure_url ?? uploaded.public_id ?? null;
          }
        } catch {
          // Fall through to local dev fallback if available
        }
      }

      if (!imageRef && !process.env.VERCEL) {
        const safeName = `discipline-${rawKind}-${crypto.randomUUID().slice(0, 8)}.${ext === "heic" ? "jpg" : ext}`;
        const targetDir = path.join(process.cwd(), "public", "media");
        await fs.mkdir(targetDir, { recursive: true });
        await fs.writeFile(path.join(targetDir, safeName), buffer);
        imageRef = `/media/${safeName}`;
      }

      if (!imageRef) {
        throw new ProblemError(502, "upload_failed", "Upload failed", "Could not store image. Try again or paste an image URL.");
      }

      // Immediately persist into site_settings.social so the homepage updates right away
      const socialKey = `discipline_cover_${rawKind}`;
      await withAdminRole(admin.adminId, admin.aal, async (tx) => {
        await tx.query(
          `update site_settings
              set social = coalesce(social, '{}'::jsonb) || jsonb_build_object($1::text, $2::text)
            where id = 1`,
          [socialKey, imageRef]
        );
      });

      invalidateCache("catalog");
      try {
        revalidatePath("/", "layout");
      } catch {
        // Ignore outside Next.js request lifecycle
      }

      return NextResponse.json({ imageRef }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}
