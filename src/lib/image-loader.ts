"use client";

export interface ImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

/**
 * Custom Next.js image loader that offloads image optimization to Cloudinary's
 * edge CDN and serves local static assets directly with zero Vercel Image
 * Optimization transformations.
 */
export default function hephzibahImageLoader({
  src,
  width,
  quality = 80,
}: ImageLoaderParams): string {
  const trimmed = src.trim();

  // Offload Cloudinary HTTPS URLs to native edge transforms
  const cloudinaryMatch = trimmed.match(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/
  );
  if (cloudinaryMatch?.[1] && cloudinaryMatch[2]) {
    const rest = cloudinaryMatch[2];
    if (rest.includes("f_auto")) {
      return trimmed;
    }
    return `${cloudinaryMatch[1]}f_auto,q_${quality},w_${width},c_limit/${rest}`;
  }

  // Local static assets (/media/...) served directly from Edge CDN
  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  return trimmed;
}
