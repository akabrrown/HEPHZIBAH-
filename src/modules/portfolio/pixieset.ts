import { z } from "zod";
import type { AdminSessionPayload } from "@/lib/auth";
import { ProblemError } from "@/lib/errors";
import {
  addAdminMediaAsset,
  listAdminPortfolio,
  upsertAdminPortfolioItem,
} from "@/modules/portfolio/service";
import { serviceKindValues } from "@/modules/catalog/schema";

export const pixiesetImportSchema = z.object({
  url: z.string().trim().optional(),
  image_urls: z.array(z.string().trim().url()).max(80).optional(),
  title: z.string().trim().max(120).optional(),
  kind: z.enum(serviceKindValues).default("photography"),
  location_text: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(600).optional(),
  is_featured: z.boolean().default(true),
  is_published: z.boolean().default(true),
  client_consent_verified: z.boolean().default(true),
  max_photos: z.number().int().min(1).max(80).default(40),
});

export type PixiesetImportInput = z.infer<typeof pixiesetImportSchema>;

/**
 * Strictly validates that a URL is an HTTPS Pixieset gallery URL.
 * Blocks SSRF attempts against localhost, private IPs, or non-Pixieset hosts.
 */
export function validatePixiesetUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new ProblemError(422, "invalid_url", "Invalid URL", "Enter a valid Pixieset gallery URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new ProblemError(
      422,
      "invalid_protocol",
      "HTTPS required",
      "Pixieset gallery URLs must start with https://."
    );
  }

  if (parsed.username || parsed.password || parsed.port) {
    throw new ProblemError(
      422,
      "invalid_url",
      "Unsupported URL format",
      "Remove credentials or custom ports from the gallery URL."
    );
  }

  const host = parsed.hostname.toLowerCase();
  const isAllowedHost = host === "pixieset.com" || host.endsWith(".pixieset.com");
  if (!isAllowedHost) {
    throw new ProblemError(
      422,
      "unsupported_host",
      "Pixieset URL required",
      "Only *.pixieset.com gallery URLs are supported."
    );
  }

  parsed.hash = "";
  return parsed;
}

function slugify(value: string): string {
  const clean = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return clean || `gallery-${Date.now()}`;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export interface ExtractedPixiesetGallery {
  title: string;
  images: Array<{ url: string; alt: string }>;
}

/**
 * Extracts gallery title and unique high-resolution Pixieset image URLs from HTML.
 */
export function extractPixiesetGallery(
  html: string,
  sourceUrl: string,
  maxPhotos = 40
): ExtractedPixiesetGallery {
  // 1. Extract title from og:title or <title>
  const ogTitleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i);
  const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);

  const fallbackSlugTitle = new URL(sourceUrl).pathname
    .split("/")
    .filter(Boolean)
    .pop()
    ?.replace(/[-_]+/g, " ");

  let title = decodeHtmlEntities(
    ogTitleMatch?.[1] ?? titleTagMatch?.[1] ?? fallbackSlugTitle ?? "Pixieset Gallery"
  );
  title = title.replace(/\s+by\s+HEPHZIBAH\s+PHOTOGRAPHY$/i, "").trim() || "Pixieset Gallery";

  // 2. Extract all images.pixieset.com URLs (full https:// or protocol-relative // or JSON-escaped \/)
  const normalizedHtml = html.replace(/\\\//g, "/");
  const urlPattern = /(?:https?:)?\/\/images\.pixieset\.com\/[0-9a-zA-Z/_-]+\.(?:jpg|jpeg|png|webp)/gi;
  const rawMatches = normalizedHtml.match(urlPattern) ?? [];

  const seenHashes = new Set<string>();
  const images: Array<{ url: string; alt: string }> = [];

  for (const raw of rawMatches) {
    const fullUrl = raw.startsWith("http") ? raw : `https:${raw}`;
    const lower = fullUrl.toLowerCase();

    // Skip icons, thumbnails, and protection gifs
    if (
      lower.includes("image-protect") ||
      lower.endsWith("-touch.jpg") ||
      lower.endsWith("-thumb.jpg") ||
      lower.endsWith("-small.jpg")
    ) {
      continue;
    }

    // Deduplicate by asset hash prefix (before -large/-xlarge/-cover/-medium)
    const hashMatch = fullUrl.match(/images\.pixieset\.com\/([^/]+\/[a-f0-9]+)/i);
    const dedupeKey = hashMatch?.[1]?.toLowerCase() ?? lower;
    if (seenHashes.has(dedupeKey)) {
      continue;
    }
    seenHashes.add(dedupeKey);

    images.push({
      url: fullUrl,
      alt: `${title} photo ${images.length + 1}`,
    });

    if (images.length >= maxPhotos) {
      break;
    }
  }

  return { title, images };
}

export async function importPixiesetGallery(
  admin: AdminSessionPayload,
  rawInput: unknown
) {
  const parsed = pixiesetImportSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ProblemError(
      422,
      "validation_error",
      "Invalid Pixieset import request",
      "Check the gallery URL and options.",
      { fieldErrors: parsed.error.flatten().fieldErrors }
    );
  }

  const input = parsed.data;
  const directUrls = (input.image_urls ?? []).filter((raw) => {
    try {
      const u = new URL(raw);
      const h = u.hostname.toLowerCase();
      return (
        u.protocol === "https:" &&
        (h === "images.pixieset.com" || h === "res.cloudinary.com")
      );
    } catch {
      return false;
    }
  });

  let extracted: ExtractedPixiesetGallery;
  let sourceNote = "Bulk URL import";

  if (directUrls.length > 0) {
    const title = input.title?.trim() || "Imported Photography Collection";
    extracted = {
      title,
      images: directUrls.slice(0, input.max_photos).map((u, idx) => ({
        url: u,
        alt: `${title} photo ${idx + 1}`,
      })),
    };
    if (input.url?.trim()) {
      sourceNote = `Imported from ${validatePixiesetUrl(input.url).toString()}`;
    }
  } else {
    if (!input.url?.trim()) {
      throw new ProblemError(
        422,
        "missing_source",
        "Gallery URL or image links required",
        "Provide a public Pixieset gallery URL or paste image URLs (one per line)."
      );
    }

    const safeUrl = validatePixiesetUrl(input.url);
    sourceNote = `Imported from ${safeUrl.toString()}`;

    let html: string;
    try {
      const MAX_REDIRECTS = 3;
      let currentUrl = safeUrl;
      let response: Response | null = null;

      for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        const res = await fetch(currentUrl.toString(), {
          method: "GET",
          redirect: "manual",
          signal: AbortSignal.timeout(12_000),
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml",
          },
        });

        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get("location");
          if (!location || hop === MAX_REDIRECTS) {
            throw new ProblemError(
              422,
              "pixieset_redirect_blocked",
              "Pixieset redirect limit exceeded",
              "Paste the direct images.pixieset.com photo links below instead."
            );
          }
          const resolved = new URL(location, currentUrl).toString();
          // Validate EVERY redirect target BEFORE following to prevent redirect-based SSRF
          currentUrl = validatePixiesetUrl(resolved);
          continue;
        }

        response = res;
        break;
      }

      if (!response || !response.ok) {
        throw new ProblemError(
          422,
          "pixieset_fetch_failed",
          "Pixieset blocked automated fetch",
          `Pixieset returned HTTP ${response?.status ?? 502} (bot protection). Paste the direct images.pixieset.com photo links below instead.`
        );
      }

      html = await response.text();
    } catch (err) {
      if (err instanceof ProblemError) throw err;
      throw new ProblemError(
        502,
        "pixieset_unreachable",
        "Unable to reach Pixieset",
        "Check your network connection or paste the direct photo links below."
      );
    }

    if (html.includes("challenges.cloudflare.com") || html.includes("<title>Just a moment...</title>")) {
      throw new ProblemError(
        422,
        "pixieset_bot_challenge",
        "Pixieset bot protection active",
        "Pixieset presented a Cloudflare verification challenge to the server. Paste the direct images.pixieset.com photo links into the bulk URL box instead."
      );
    }

    extracted = extractPixiesetGallery(html, safeUrl.toString(), input.max_photos);
  }

  if (extracted.images.length === 0) {
    throw new ProblemError(
      422,
      "no_images_found",
      "No public photos found",
      "No public photos were detected. Confirm the collection is public or paste direct images.pixieset.com links."
    );
  }

  const finalTitle = input.title?.trim() || extracted.title;
  const finalSlug = slugify(finalTitle);

  const existing = (await listAdminPortfolio(admin)).find((p) => p.slug === finalSlug);

  const savedItem = await upsertAdminPortfolioItem(admin, {
    id: existing?.id,
    kind: input.kind,
    slug: finalSlug,
    title: finalTitle,
    summary: input.summary?.trim() || `Imported photography collection (${extracted.images.length} photos).`,
    location_text: input.location_text?.trim() || "Accra",
    status: input.is_published ? "published" : "draft",
    is_featured: input.is_featured,
    client_consent_to_publish: input.client_consent_verified,
    consent_note: sourceNote,
    sort_order: existing?.sort_order ?? 1,
  });

  let importedCount = 0;
  for (let idx = 0; idx < extracted.images.length; idx++) {
    const img = extracted.images[idx]!;
    await addAdminMediaAsset(admin, savedItem.id, {
      type: "image",
      cloudinary_public_id: img.url,
      width: 1600,
      height: 1067,
      alt_text: img.alt,
      position: idx,
      is_cover: idx === 0,
    });
    importedCount++;
  }

  return {
    item: savedItem,
    importedCount,
    sourceUrl: input.url?.trim() || null,
  };
}
