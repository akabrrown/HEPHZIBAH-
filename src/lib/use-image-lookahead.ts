"use client";

import { useEffect } from "react";

const MAX_PRELOADED = 120;
const preloadedUrls = new Set<string>();

function preloadImageUrl(url: string): void {
  if (!url || preloadedUrls.has(url)) return;
  if (preloadedUrls.size >= MAX_PRELOADED) {
    const oldest = preloadedUrls.values().next().value;
    if (oldest) preloadedUrls.delete(oldest);
  }
  preloadedUrls.add(url);

  const img = new Image();
  img.decoding = "async";
  img.src = url;
  if (typeof img.decode === "function") {
    img.decode().catch(() => undefined);
  }
}

/**
 * Predictive lookahead buffer: silently pre-fetches and pre-decodes adjacent
 * sequential images (N+1, N+2, N-1) into browser RAM for 0ms navigation.
 * Automatically skips when the visitor has Data Saver enabled.
 */
export function useImageLookahead(
  urls: Array<string | null | undefined>,
  activeIndex: number | null,
  offsets: readonly number[] = [1, 2, -1]
): void {
  useEffect(() => {
    if (activeIndex === null || urls.length <= 1) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    const total = urls.length;
    for (const offset of offsets) {
      const targetIdx = ((activeIndex + offset) % total + total) % total;
      const targetUrl = urls[targetIdx];
      if (targetUrl) {
        preloadImageUrl(targetUrl);
      }
    }
  }, [urls, activeIndex, offsets]);
}
