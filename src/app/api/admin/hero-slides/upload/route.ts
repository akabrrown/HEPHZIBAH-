import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { ProblemError, toProblemResponse } from "@/lib/errors";
import { protectEndpoint } from "@/lib/rate-limit";
import { withApiTelemetry } from "@/lib/telemetry";
import { generateRequestId } from "@/lib/tokens";
import { createAdminHeroSlide } from "@/modules/hero-slides/service";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  // AVIF / HEIC: ....ftyp
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii").toLowerCase();
    if (brand.includes("avif") || brand.includes("avis")) return "avif";
    if (brand.includes("heic") || brand.includes("heix") || brand.includes("mif1")) return "heic";
  }
  return null;
}

function deriveAltFromFilename(filename: string): string {
  const stem = filename
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (stem.length >= 3) {
    return `${stem}, Hephzibah Media showcase`;
  }
  return "Hephzibah Media hero showcase photograph";
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  return withApiTelemetry("POST", "/api/admin/hero-slides/upload", async () => {
    try {
      protectEndpoint(req, {
        keyPrefix: "admin-hero-upload:5m",
        maxRequests: 25,
        windowMs: 5 * 60_000,
        customMessage: "Upload limit reached. Please wait a moment before uploading more slides.",
      });

      const admin = await requireAdmin("content");

      const formData = await req.formData().catch(() => null);
      if (!formData) {
        throw new ProblemError(
          400,
          "invalid_form_data",
          "Invalid upload payload",
          "Send a multipart/form-data request containing an image file."
        );
      }

      const file = formData.get("file");
      if (!(file instanceof File) || file.size === 0) {
        throw new ProblemError(
          422,
          "missing_file",
          "No image selected",
          "Choose a JPEG, PNG, WebP, or AVIF image file to upload."
        );
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        throw new ProblemError(
          413,
          "file_too_large",
          "Image exceeds 15 MB limit",
          "Resize or compress the image below 15 MB before uploading."
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = detectImageExtension(buffer);
      if (!ext) {
        throw new ProblemError(
          422,
          "unsupported_image",
          "Unsupported image format",
          "Please upload a valid JPEG, PNG, WebP, or AVIF image."
        );
      }

      const rawAlt = formData.get("alt_text");
      const altText =
        typeof rawAlt === "string" && rawAlt.trim().length >= 3
          ? rawAlt.trim().slice(0, 300)
          : deriveAltFromFilename(file.name);

      const env = getServerEnv();
      let imageRef: string | null = null;

      // Primary: upload server-side to Cloudinary (works on Vercel & localhost, bypasses browser blockers)
      if (
        env.CLOUDINARY_API_KEY &&
        env.CLOUDINARY_API_SECRET &&
        env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
      ) {
        const folder = "hephzibah/hero";
        const timestamp = Math.floor(Date.now() / 1000);
        const paramsToSign = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
        const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

        const cloudForm = new FormData();
        cloudForm.append("file", new Blob([buffer], { type: file.type || `image/${ext}` }), file.name || `hero.${ext}`);
        cloudForm.append("api_key", env.CLOUDINARY_API_KEY);
        cloudForm.append("timestamp", String(timestamp));
        cloudForm.append("signature", signature);
        cloudForm.append("folder", folder);

        try {
          const uploadRes = await fetch(
            `https://api.cloudinary.com/v1_1/${env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
            {
              method: "POST",
              body: cloudForm,
              signal: AbortSignal.timeout(25_000),
            }
          );
          const uploaded = (await uploadRes.json().catch(() => null)) as {
            secure_url?: string;
            public_id?: string;
            error?: { message?: string };
          } | null;

          if (uploadRes.ok && (uploaded?.secure_url || uploaded?.public_id)) {
            imageRef = uploaded.secure_url ?? uploaded.public_id ?? null;
          } else {
            console.error(
              JSON.stringify({
                level: "error",
                event: "hero_slide_cloudinary_upload_failed",
                status: uploadRes.status,
                message: uploaded?.error?.message ?? "unknown",
              })
            );
          }
        } catch (err) {
          console.error(
            JSON.stringify({
              level: "error",
              event: "hero_slide_cloudinary_network_error",
              message: err instanceof Error ? err.message : String(err),
            })
          );
        }
      }

      // Local dev fallback: save into public/media/ if Cloudinary wasn't reachable
      if (!imageRef && !process.env.VERCEL) {
        const safeName = `hero-upload-${crypto.randomUUID().slice(0, 12)}.${ext === "heic" ? "jpg" : ext}`;
        const targetDir = path.join(process.cwd(), "public", "media");
        await fs.mkdir(targetDir, { recursive: true });
        await fs.writeFile(path.join(targetDir, safeName), buffer);
        imageRef = `/media/${safeName}`;
      }

      if (!imageRef) {
        throw new ProblemError(
          502,
          "upload_failed",
          "Image upload failed",
          "Could not reach Cloudinary to store the uploaded image. Check Cloudinary credentials or paste a hosted image URL."
        );
      }

      const slide = await createAdminHeroSlide(admin, {
        image_public_id: imageRef,
        alt_text: altText,
        focal_x: 50,
        focal_y: 30,
        is_active: true,
      });

      return NextResponse.json(slide, {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      });
    } catch (err) {
      return toProblemResponse(err, req.nextUrl.pathname, requestId);
    }
  });
}
