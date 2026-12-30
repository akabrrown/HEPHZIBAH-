"use client";

import { ExternalLink, Play, X } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  getVideoEmbedUrl,
  getVideoExternalUrl,
  resolveVideoPosterUrl,
} from "@/lib/media";
import type { VideoProvider } from "@/modules/portfolio/schema";

const warmedOrigins = new Set<string>();

function warmVideoOrigin(provider: VideoProvider): void {
  const origin =
    provider === "youtube"
      ? "https://www.youtube-nocookie.com"
      : "https://player.vimeo.com";
  if (warmedOrigins.has(origin) || typeof document === "undefined") return;
  warmedOrigins.add(origin);
  const link = document.createElement("link");
  link.rel = "preconnect";
  link.href = origin;
  link.crossOrigin = "anonymous";
  document.head.appendChild(link);
}

function formatDuration(seconds: number | null | undefined): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface LiteVideoPlayerProps {
  provider: VideoProvider;
  videoId: string;
  posterPublicId?: string | null;
  title: string;
  caption?: string | null;
  durationSeconds?: number | null;
  isPlaying: boolean;
  onPlay: () => void;
  onStop: () => void;
  autoUnloadOffscreen?: boolean;
  className?: string;
}

/**
 * Zero-weight Lite Video Facade:
 * - Renders only a compressed poster image until clicked (0 KB YouTube/Vimeo JS on load).
 * - Preconnects to the video origin only on hover/focus.
 * - Enforces single active player via parent state.
 * - Auto-unmounts the iframe when scrolled out of the viewport to reclaim RAM/CPU/bandwidth.
 */
export function LiteVideoPlayer({
  provider,
  videoId,
  posterPublicId,
  title,
  caption,
  durationSeconds,
  isPlaying,
  onPlay,
  onStop,
  autoUnloadOffscreen = true,
  className = "",
}: LiteVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-unload iframe when scrolled completely out of viewport for >1.5s
  useEffect(() => {
    if (!isPlaying || !autoUnloadOffscreen) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    let unloadTimer: number | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (!entry.isIntersecting) {
          if (unloadTimer === null) {
            unloadTimer = window.setTimeout(() => {
              onStop();
            }, 1500);
          }
        } else if (unloadTimer !== null) {
          window.clearTimeout(unloadTimer);
          unloadTimer = null;
        }
      },
      { threshold: 0 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (unloadTimer !== null) window.clearTimeout(unloadTimer);
    };
  }, [isPlaying, autoUnloadOffscreen, onStop]);

  const posterUrl = resolveVideoPosterUrl(posterPublicId, provider, videoId, { width: 1400 });
  const embedUrl = getVideoEmbedUrl(provider, videoId);
  const externalUrl = getVideoExternalUrl(provider, videoId);
  const durationLabel = formatDuration(durationSeconds);

  return (
    <div
      ref={containerRef}
      className={`relative aspect-video w-full overflow-hidden rounded-xl bg-[#0B0A09] ${className}`}
    >
      {isPlaying ? (
        <>
          <iframe
            src={embedUrl}
            title={title}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
          <button
            type="button"
            onClick={onStop}
            aria-label="Unload video player"
            className="absolute right-3 top-3 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onPlay}
          onMouseEnter={() => warmVideoOrigin(provider)}
          onFocus={() => warmVideoOrigin(provider)}
          aria-label={`Play video: ${caption ?? title}`}
          className="group relative block h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posterUrl}
            alt={title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 transition-colors group-hover:bg-black/25">
            <span className="font-ui inline-flex min-h-[54px] items-center gap-2.5 rounded-full bg-[var(--cyan)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--btn-action-text)] shadow-[0_14px_34px_-10px_rgba(212,175,106,0.6)]">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Play film</span>
            </span>
          </span>
          {durationLabel && (
            <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/75 px-3 py-1 font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[#F7F4EE] backdrop-blur-md">
              {durationLabel}
            </span>
          )}
          <span className="sr-only">External link: {externalUrl}</span>
        </button>
      )}
    </div>
  );
}

export function VideoExternalLink({
  provider,
  videoId,
}: {
  provider: VideoProvider;
  videoId: string;
}) {
  return (
    <a
      href={getVideoExternalUrl(provider, videoId)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-[44px] items-center gap-1 text-[var(--cyan)] underline underline-offset-4"
    >
      <span>Open on {provider === "youtube" ? "YouTube" : "Vimeo"}</span>
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
}
