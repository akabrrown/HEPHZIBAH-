"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  GalleryHorizontalEnd,
  Grid3X3,
  LayoutGrid,
  Maximize2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LUXURY_EASE, LUXURY_SPRINGS } from "@/components/motion/luxury-motion";
import { LiteVideoPlayer, VideoExternalLink } from "@/components/ui/lite-video-player";
import {
  resolveImageUrl,
  resolveVideoPosterUrl,
} from "@/lib/media";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useImageLookahead } from "@/lib/use-image-lookahead";
import type { MediaAsset } from "@/modules/portfolio/schema";

type ViewMode = "monograph" | "runway" | "archive";

const EDITORIAL_PAGE_SIZE = 24;
const CONTACT_PAGE_SIZE = 48;

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: typeof LayoutGrid }> = [
  { id: "monograph", label: "Monograph", icon: LayoutGrid },
  { id: "runway", label: "Runway", icon: GalleryHorizontalEnd },
  { id: "archive", label: "Archive", icon: Grid3X3 },
];

type SpreadEntry = {
  asset: MediaAsset;
  index: number;
};

type MonographSpread =
  | { kind: "video"; entry: SpreadEntry }
  | { kind: "cinema"; entries: [SpreadEntry] }
  | { kind: "diptych-left"; entries: [SpreadEntry, SpreadEntry] }
  | { kind: "diptych-right"; entries: [SpreadEntry, SpreadEntry] }
  | { kind: "triptych"; entries: [SpreadEntry, SpreadEntry, SpreadEntry] };

/**
 * Partitions frames into balanced architectural monograph spreads
 * (asymmetric diptychs, centered triptychs, and full-width cinema plates)
 * so every screen size has zero orphan cells or awkward vertical gaps.
 */
function buildMonographSpreads(assets: MediaAsset[]): MonographSpread[] {
  const spreads: MonographSpread[] = [];
  let imageBuffer: SpreadEntry[] = [];
  let cycle = 0;

  const flushImages = () => {
    let cursor = 0;
    while (cursor < imageBuffer.length) {
      const rem = imageBuffer.length - cursor;

      if (rem === 1) {
        spreads.push({ kind: "cinema", entries: [imageBuffer[cursor]!] });
        cursor += 1;
      } else if (rem === 2) {
        const dir = cycle % 2 === 0 ? "diptych-left" : "diptych-right";
        spreads.push({
          kind: dir,
          entries: [imageBuffer[cursor]!, imageBuffer[cursor + 1]!],
        });
        cursor += 2;
        cycle += 1;
      } else if (rem === 3) {
        spreads.push({
          kind: "triptych",
          entries: [
            imageBuffer[cursor]!,
            imageBuffer[cursor + 1]!,
            imageBuffer[cursor + 2]!,
          ],
        });
        cursor += 3;
        cycle += 1;
      } else if (rem === 4) {
        spreads.push({
          kind: "diptych-left",
          entries: [imageBuffer[cursor]!, imageBuffer[cursor + 1]!],
        });
        spreads.push({
          kind: "diptych-right",
          entries: [imageBuffer[cursor + 2]!, imageBuffer[cursor + 3]!],
        });
        cursor += 4;
        cycle += 2;
      } else {
        const step = cycle % 4;
        if (step === 0) {
          spreads.push({
            kind: "diptych-left",
            entries: [imageBuffer[cursor]!, imageBuffer[cursor + 1]!],
          });
          cursor += 2;
        } else if (step === 1) {
          spreads.push({
            kind: "triptych",
            entries: [
              imageBuffer[cursor]!,
              imageBuffer[cursor + 1]!,
              imageBuffer[cursor + 2]!,
            ],
          });
          cursor += 3;
        } else if (step === 2) {
          spreads.push({
            kind: "cinema",
            entries: [imageBuffer[cursor]!],
          });
          cursor += 1;
        } else {
          spreads.push({
            kind: "diptych-right",
            entries: [imageBuffer[cursor]!, imageBuffer[cursor + 1]!],
          });
          cursor += 2;
        }
        cycle += 1;
      }
    }
    imageBuffer = [];
  };

  assets.forEach((asset, index) => {
    if (asset.type === "video_embed" && asset.video_provider && asset.video_id) {
      flushImages();
      spreads.push({ kind: "video", entry: { asset, index } });
    } else {
      imageBuffer.push({ asset, index });
    }
  });
  flushImages();

  return spreads;
}

/**
 * MonographPlate: Museum-grade framed photograph with subtle scale reveal,
 * portrait-safe framing, and clean outside-the-frame plate indexing.
 */
function MonographPlate({
  asset,
  idx,
  total,
  title,
  aspectClass,
  imageWidth = 1400,
  className = "",
  onOpen,
}: {
  asset: MediaAsset;
  idx: number;
  total: number;
  title: string;
  aspectClass: string;
  imageWidth?: number;
  className?: string;
  onOpen: (index: number) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const imageUrl = resolveImageUrl(asset.cloudinary_public_id, { width: imageWidth });
  const plateNo = String(idx + 1).padStart(2, "0");

  return (
    <motion.figure
      initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.65, ease: LUXURY_EASE }}
      className={`group flex flex-col ${className}`}
    >
      <button
        type="button"
        onClick={() => onOpen(idx)}
        aria-label={`Open plate ${idx + 1} of ${total} in full screen`}
        className={`relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--ink-2)] text-left transition-[border-color,box-shadow] duration-300 hover:border-[var(--cyan)]/60 hover:shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:rounded-2xl ${aspectClass}`}
      >
        <img
          src={imageUrl}
          alt={asset.alt_text ?? `${title} plate ${idx + 1}`}
          width={asset.width ?? 1600}
          height={asset.height ?? 1067}
          loading={idx < 4 ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover object-[50%_20%] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/65 text-[#F7F4EE] opacity-0 backdrop-blur-md transition-[opacity,transform] duration-300 group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </button>

      <figcaption className="mt-2.5 flex items-center justify-between gap-3 px-0.5">
        <span className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--muted-text)] transition-colors group-hover:text-[var(--cyan)]">
          Plate {plateNo}
        </span>
        {asset.caption && (
          <span className="truncate text-xs text-[var(--grey)]">
            {asset.caption}
          </span>
        )}
      </figcaption>
    </motion.figure>
  );
}

/**
 * Multi-Plane Spatial Runway Lookbook (inspired by luxury fashion lookbooks)
 */
function RunwayLookbook({
  assets,
  title,
  onOpenLightbox,
}: {
  assets: MediaAsset[];
  title: string;
  onOpenLightbox: (index: number) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stripRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const total = assets.length;
  const goNext = useCallback(() => setActiveIndex((i) => (i + 1) % total), [total]);
  const goPrev = useCallback(() => setActiveIndex((i) => (i - 1 + total) % total), [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  // Predictive lookahead buffer: pre-decode N+1, N+2, N-1 runway frames
  const runwayUrls = useMemo(
    () =>
      assets.map((a) =>
        a.type === "image"
          ? resolveImageUrl(a.cloudinary_public_id, { width: 1200 })
          : resolveImageUrl(a.poster_public_id, { width: 1200 })
      ),
    [assets]
  );
  useImageLookahead(runwayUrls, activeIndex);

  // Keep filmstrip centered on active thumb
  useEffect(() => {
    const el = stripRef.current?.children[activeIndex] as HTMLElement | undefined;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [activeIndex]);

  // Show a window of [-2, -1, 0, +1, +2] around activeIndex for smooth 60fps 3D stacking even with 900+ photos
  const offsets = [-2, -1, 0, 1, 2].filter((off) => total > Math.abs(off));
  const current = assets[activeIndex]!;

  // Show a sliding window of up to 40 filmstrip thumbs around activeIndex
  const stripStart = Math.max(0, Math.min(activeIndex - 15, Math.max(0, total - 36)));
  const stripEnd = Math.min(total, stripStart + 36);
  const stripSlice = assets.slice(stripStart, stripEnd);

  return (
    <div className="space-y-6">
      {/* Multi-Plane Depth Stage */}
      <div
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          touchStartX.current = null;
          if (dx < -45) goNext();
          if (dx > 45) goPrev();
        }}
        className="relative flex h-[430px] w-full select-none items-center justify-center overflow-hidden rounded-3xl border border-[var(--hairline)] bg-[var(--ink-2)] sm:h-[540px] lg:h-[620px]"
      >
        {/* Subtle collection index watermark */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-serif-display text-[clamp(7rem,22vw,16rem)] font-medium leading-none text-[var(--white)]/[0.03]"
        >
          {String(activeIndex + 1).padStart(2, "0")}
        </span>

        {offsets.map((offset) => {
          const idx = (activeIndex + offset + total) % total;
          const item = assets[idx]!;
          const isCenter = offset === 0;
          const imgUrl = resolveImageUrl(
            item.type === "video_embed" ? item.poster_public_id : item.cloudinary_public_id,
            { width: isCenter ? 1600 : 900 }
          );

          const xPercent = offset * 62;
          const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.78 : 0.6;
          const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.45 : 0.14;
          const zIndex = isCenter ? 30 : 20 - Math.abs(offset) * 5;

          return (
            <motion.button
              key={`${item.id}-${offset}`}
              type="button"
              onClick={() => (isCenter ? onOpenLightbox(idx) : setActiveIndex(idx))}
              aria-label={
                isCenter
                  ? `Expand look ${idx + 1} of ${total}`
                  : `Bring look ${idx + 1} to center`
              }
              animate={{
                x: `${xPercent}%`,
                scale,
                opacity,
              }}
              transition={LUXURY_SPRINGS.fluid}
              style={{ zIndex }}
              className={`absolute h-[78%] w-[78%] max-w-[680px] overflow-hidden rounded-2xl border bg-[var(--black)] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:h-[82%] sm:w-[62%] ${
                isCenter
                  ? "cursor-zoom-in border-[var(--cyan)]/60"
                  : "cursor-pointer border-[var(--hairline)]"
              }`}
            >
              <img
                src={imgUrl}
                alt={item.alt_text ?? `${title} look ${idx + 1}`}
                className={`h-full w-full object-cover object-[50%_20%] transition-[filter] duration-500 ${
                  isCenter ? "blur-0" : "blur-[2px]"
                }`}
              />
            </motion.button>
          );
        })}

        {/* Floating HUD Controls */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-40 flex items-center justify-between gap-3 sm:inset-x-6 sm:bottom-6">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-4 py-2 backdrop-blur-md">
            <span className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A]">
              Look {String(activeIndex + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous look"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/70 text-[#F7F4EE] backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenLightbox(activeIndex)}
              aria-label="Open current look in full screen"
              className="font-ui inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#D4AF6A] px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B0A09] transition-colors hover:bg-[#E6C78A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Full Screen</span>
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next look"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/70 text-[#F7F4EE] backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Synchronized Horizontal Filmstrip Scrubber */}
      <div className="space-y-2">
        <div
          ref={stripRef}
          className="flex items-center gap-2 overflow-x-auto py-1"
          aria-label="Collection filmstrip"
        >
          {stripSlice.map((item, localIdx) => {
            const globalIdx = stripStart + localIdx;
            const active = globalIdx === activeIndex;
            const thumbUrl = resolveImageUrl(
              item.type === "video_embed" ? item.poster_public_id : item.cloudinary_public_id,
              { width: 320 }
            );
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(globalIdx)}
                aria-label={`Jump to photo ${globalIdx + 1}`}
                aria-current={active ? "true" : undefined}
                className={`relative h-16 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-[transform,border-color,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:h-20 sm:w-24 ${
                  active
                    ? "scale-105 border-[var(--cyan)] opacity-100"
                    : "border-[var(--hairline)] opacity-55 hover:opacity-90"
                }`}
              >
                <img
                  src={thumbUrl}
                  alt={item.alt_text ?? `${title} thumbnail ${globalIdx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
        {current.caption && (
          <p className="text-center text-xs text-[var(--grey)]">{current.caption}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Full-bleed Parallax Collection Cover Hero
 */
export function CollectionHero({
  title,
  summary,
  kind,
  location,
  year,
  photoCount,
  coverUrl,
}: {
  title: string;
  summary?: string | null;
  kind: string;
  location?: string | null;
  year?: string | null;
  photoCount: number;
  coverUrl: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.12]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.25]);

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-[58vh] w-full items-end overflow-hidden bg-[#0B0A09] text-[#F7F4EE] sm:min-h-[66vh]"
    >
      <motion.img
        src={coverUrl}
        alt={title}
        fetchPriority="high"
        decoding="sync"
        style={prefersReducedMotion ? undefined : { y: imageY, scale: imageScale }}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/45 to-black/35"
        aria-hidden="true"
      />

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: textOpacity }}
        className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-12 pt-28 sm:px-6 sm:pb-16 lg:px-8"
      >
        <div className="flex flex-wrap items-center gap-3 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A]">
          <span>{kind}</span>
          {location && <span>/ {location}</span>}
          {year && <span>/ {year}</span>}
          <span>/ {photoCount} {photoCount === 1 ? "Frame" : "Frames"}</span>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: LUXURY_EASE }}
          className="mt-3 max-w-4xl font-serif-display text-4xl font-medium leading-[0.98] tracking-[-0.025em] text-[#F7F4EE] sm:text-6xl lg:text-7xl"
        >
          {title}
        </motion.h1>

        {summary && (
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: LUXURY_EASE }}
            className="mt-4 max-w-2xl text-sm leading-relaxed text-[#F7F4EE]/85 sm:text-base"
          >
            {summary}
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}

export function PortfolioGalleryClient({
  assets: initialAssets,
  title,
  slug,
  totalCount,
}: {
  assets: MediaAsset[];
  title: string;
  slug?: string;
  totalCount?: number;
}) {
  const [loadedAssets, setLoadedAssets] = useState<MediaAsset[]>(initialAssets);
  const [loadingMore, setLoadingMore] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("monograph");
  const [visibleCount, setVisibleCount] = useState(EDITORIAL_PAGE_SIZE);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lightboxRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  useFocusTrap(lightboxRef, lightboxIndex !== null);

  const effectiveTotal = Math.max(totalCount ?? loadedAssets.length, loadedAssets.length);

  const lightboxUrls = useMemo(
    () =>
      loadedAssets.map((a) =>
        a.type === "image"
          ? resolveImageUrl(a.cloudinary_public_id, { width: 1600 })
          : a.video_provider && a.video_id
            ? resolveVideoPosterUrl(a.poster_public_id, a.video_provider, a.video_id, { width: 1600 })
            : resolveImageUrl(a.poster_public_id, { width: 1600 })
      ),
    [loadedAssets]
  );
  useImageLookahead(lightboxUrls, lightboxIndex);

  const handleLoadMore = useCallback(async () => {
    const step = viewMode === "archive" ? CONTACT_PAGE_SIZE : EDITORIAL_PAGE_SIZE;
    if (visibleCount + step <= loadedAssets.length || !slug || loadedAssets.length >= effectiveTotal) {
      setVisibleCount((prev) => Math.min(loadedAssets.length, prev + step));
      return;
    }
    setLoadingMore(true);
    try {
      const fetchLimit = Math.min(step, 60);
      const res = await fetch(
        `/api/portfolio/${encodeURIComponent(slug)}/media?offset=${loadedAssets.length}&limit=${fetchLimit}`
      );
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as { assets?: MediaAsset[] } | null;
        const incoming = data?.assets ?? [];
        if (incoming.length > 0) {
          setLoadedAssets((prev) => {
            const seen = new Set(prev.map((a) => a.id));
            const unique = incoming.filter((a) => !seen.has(a.id));
            return [...prev, ...unique];
          });
          setVisibleCount((prev) => prev + incoming.length);
        }
      }
    } finally {
      setLoadingMore(false);
    }
  }, [viewMode, visibleCount, loadedAssets.length, slug, effectiveTotal]);

  const handleModeChange = (mode: ViewMode) => {
    setActiveVideoId(null);
    setViewMode(mode);
    setVisibleCount(mode === "archive" ? CONTACT_PAGE_SIZE : EDITORIAL_PAGE_SIZE);
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % loadedAssets.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + loadedAssets.length) % loadedAssets.length
        );
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, loadedAssets.length]);

  const activeAsset = lightboxIndex !== null ? loadedAssets[lightboxIndex] : null;
  const pageStep = viewMode === "archive" ? CONTACT_PAGE_SIZE : EDITORIAL_PAGE_SIZE;
  const visibleAssets = loadedAssets.slice(0, visibleCount);
  const remaining = Math.max(0, effectiveTotal - visibleAssets.length);
  const monographSpreads = useMemo(
    () => buildMonographSpreads(visibleAssets),
    [visibleAssets]
  );

  return (
    <>
      {/* Sticky Luxury View-Mode Toolbar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div
          role="tablist"
          aria-label="Gallery viewing mode"
          className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] p-1"
        >
          {VIEW_MODES.map((m) => {
            const active = viewMode === m.id;
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeChange(m.id)}
                className={`font-ui relative inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:gap-2 sm:px-4 sm:tracking-[0.14em] ${
                  active
                    ? "text-[var(--btn-action-text)]"
                    : "text-[var(--grey)] hover:text-[var(--white)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="gallery-view-mode-pill"
                    transition={LUXURY_SPRINGS.slider}
                    className="absolute inset-0 rounded-full bg-[var(--cyan)]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>

        <p role="status" aria-live="polite" className="font-mono-meta text-xs uppercase tracking-[0.14em] text-[var(--grey)]">
          {viewMode === "runway"
            ? `${loadedAssets.length} of ${effectiveTotal} frames loaded, drag or use arrow keys`
            : `Showing ${visibleAssets.length} of ${effectiveTotal} ${effectiveTotal === 1 ? "frame" : "frames"}`}
        </p>
      </div>

      {/* Mode Views with Animated Transitions */}
      <AnimatePresence mode="wait">
        {viewMode === "runway" ? (
          <motion.div
            key="runway-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
          >
            <RunwayLookbook
              assets={loadedAssets}
              title={title}
              onOpenLightbox={(idx) => setLightboxIndex(idx)}
            />
          </motion.div>
        ) : viewMode === "monograph" ? (
          <motion.div
            key="monograph-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
            className="space-y-8 sm:space-y-12 lg:space-y-16"
          >
            {monographSpreads.map((spread, spreadIdx) => {
              if (spread.kind === "video") {
                const { asset } = spread.entry;
                if (!asset.video_provider || !asset.video_id) return null;
                return (
                  <figure
                    key={`spread-video-${asset.id}`}
                    className="overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-3 sm:p-4"
                  >
                    <LiteVideoPlayer
                      provider={asset.video_provider}
                      videoId={asset.video_id}
                      posterPublicId={asset.poster_public_id}
                      title={asset.alt_text ?? title}
                      caption={asset.caption}
                      durationSeconds={asset.duration_seconds}
                      isPlaying={activeVideoId === asset.id}
                      onPlay={() => setActiveVideoId(asset.id)}
                      onStop={() => setActiveVideoId((cur) => (cur === asset.id ? null : cur))}
                    />
                    <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--grey)]">
                      <span>{asset.caption ?? asset.alt_text}</span>
                      <VideoExternalLink
                        provider={asset.video_provider}
                        videoId={asset.video_id}
                      />
                    </figcaption>
                  </figure>
                );
              }

              if (spread.kind === "cinema") {
                const [entry] = spread.entries;
                return (
                  <div
                    key={`spread-cinema-${entry.asset.id}`}
                    className="border-y border-[var(--hairline)]/60 py-5 sm:py-8"
                  >
                    <MonographPlate
                      asset={entry.asset}
                      idx={entry.index}
                      total={effectiveTotal}
                      title={title}
                      aspectClass="aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/10]"
                      imageWidth={1800}
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                  </div>
                );
              }

              if (spread.kind === "diptych-left") {
                const [left, right] = spread.entries;
                return (
                  <div
                    key={`spread-dl-${left.asset.id}`}
                    className="grid grid-cols-2 items-center gap-3 sm:gap-6 md:grid-cols-12 lg:gap-10"
                  >
                    <MonographPlate
                      asset={left.asset}
                      idx={left.index}
                      total={effectiveTotal}
                      title={title}
                      aspectClass="aspect-[4/5] sm:aspect-[5/4]"
                      className="col-span-1 md:col-span-7"
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                    <MonographPlate
                      asset={right.asset}
                      idx={right.index}
                      total={effectiveTotal}
                      title={title}
                      aspectClass="aspect-[3/4]"
                      imageWidth={1100}
                      className="col-span-1 md:col-span-5 md:px-3 lg:px-6"
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                  </div>
                );
              }

              if (spread.kind === "diptych-right") {
                const [left, right] = spread.entries;
                return (
                  <div
                    key={`spread-dr-${left.asset.id}`}
                    className="grid grid-cols-2 items-center gap-3 sm:gap-6 md:grid-cols-12 lg:gap-10"
                  >
                    <MonographPlate
                      asset={left.asset}
                      idx={left.index}
                      total={effectiveTotal}
                      title={title}
                      aspectClass="aspect-[3/4]"
                      imageWidth={1100}
                      className="col-span-1 md:col-span-5 md:px-3 lg:px-6"
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                    <MonographPlate
                      asset={right.asset}
                      idx={right.index}
                      total={effectiveTotal}
                      title={title}
                      aspectClass="aspect-[4/5] sm:aspect-[5/4]"
                      className="col-span-1 md:col-span-7"
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                  </div>
                );
              }

              // Centered Architectural Triptych (3 plates: flanking portraits + focal centerpiece)
              const [first, center, third] = spread.entries;
              return (
                <div
                  key={`spread-tri-${spreadIdx}-${first.asset.id}`}
                  className="grid grid-cols-2 items-center gap-3 sm:gap-5 lg:grid-cols-[1fr_1.35fr_1fr] lg:gap-7"
                >
                  <MonographPlate
                    asset={first.asset}
                    idx={first.index}
                    total={effectiveTotal}
                    title={title}
                    aspectClass="aspect-[4/5]"
                    imageWidth={1000}
                    className="col-span-1"
                    onOpen={(i) => setLightboxIndex(i)}
                  />
                  <MonographPlate
                    asset={center.asset}
                    idx={center.index}
                    total={effectiveTotal}
                    title={title}
                    aspectClass="aspect-[4/3] lg:aspect-[4/5]"
                    imageWidth={1400}
                    className="col-span-2 order-first lg:order-none lg:col-span-1"
                    onOpen={(i) => setLightboxIndex(i)}
                  />
                  <MonographPlate
                    asset={third.asset}
                    idx={third.index}
                    total={effectiveTotal}
                    title={title}
                    aspectClass="aspect-[4/5]"
                    imageWidth={1000}
                    className="col-span-1"
                    onOpen={(i) => setLightboxIndex(i)}
                  />
                </div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key="archive-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
            className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4 xl:columns-5"
          >
            {visibleAssets.map((asset, idx) => {
              const imageUrl = resolveImageUrl(
                asset.type === "video_embed" ? asset.poster_public_id : asset.cloudinary_public_id,
                { width: 900 }
              );
              return (
                <figure
                  key={asset.id}
                  className="mb-3 break-inside-avoid sm:mb-4"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Open frame ${idx + 1} of ${effectiveTotal}`}
                    className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--ink-2)] transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    <img
                      src={imageUrl}
                      alt={asset.alt_text ?? `${title} frame ${idx + 1}`}
                      loading={idx < 8 ? "eager" : "lazy"}
                      decoding="async"
                      className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>
                  <figcaption className="mt-1.5 flex items-center justify-between px-0.5 font-mono-meta text-[10px] tracking-[0.14em] text-[var(--muted-text)]">
                    <span>#{String(idx + 1).padStart(3, "0")}</span>
                  </figcaption>
                </figure>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progressive On-Demand Load More Controls (Editorial & Contact Sheet modes) */}
      {viewMode !== "runway" && remaining > 0 && (
        <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void handleLoadMore()}
            className="font-ui inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-full bg-[var(--cyan)] px-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--btn-action-text)] transition-[background-color,transform] duration-200 hover:bg-[var(--cyan-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] disabled:cursor-wait disabled:opacity-60"
          >
            {loadingMore
              ? "Loading frames..."
              : `Load ${Math.min(pageStep, remaining)} more (${remaining} remaining)`}
          </button>
        </div>
      )}

      {/* Animated Full-Screen Lightbox */}
      <AnimatePresence>
        {activeAsset && lightboxIndex !== null && (
          <motion.div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeAsset.caption ?? activeAsset.alt_text ?? title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="fixed inset-0 z-[110] flex flex-col justify-between bg-[#0B0A09]/96 p-4 text-[#F7F4EE] backdrop-blur-xl sm:p-6"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              if (diff > 50) {
                setLightboxIndex((lightboxIndex - 1 + loadedAssets.length) % loadedAssets.length);
              } else if (diff < -50) {
                setLightboxIndex((lightboxIndex + 1) % loadedAssets.length);
              }
              touchStartX.current = null;
            }}
          >
            <div className="flex items-center justify-between">
              <span
                role="status"
                aria-live="polite"
                className="font-mono-meta text-xs uppercase tracking-[0.18em] text-[#D4AF6A]"
              >
                Frame {lightboxIndex + 1} of {loadedAssets.length}
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#F7F4EE] transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative my-auto flex items-center justify-center gap-3 overflow-hidden py-4">
              {loadedAssets.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + loadedAssets.length) % loadedAssets.length)
                  }
                  className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/50 text-[#F7F4EE] backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeAsset.id}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25, ease: LUXURY_EASE }}
                  className={
                    activeAsset.type === "video_embed" && activeAsset.video_provider && activeAsset.video_id
                      ? "w-full max-w-5xl overflow-hidden rounded-xl"
                      : "max-h-[78vh] max-w-5xl overflow-hidden rounded-xl"
                  }
                >
                  {activeAsset.type === "video_embed" &&
                  activeAsset.video_provider &&
                  activeAsset.video_id ? (
                    <LiteVideoPlayer
                      provider={activeAsset.video_provider}
                      videoId={activeAsset.video_id}
                      posterPublicId={activeAsset.poster_public_id}
                      title={activeAsset.alt_text ?? title}
                      caption={activeAsset.caption}
                      durationSeconds={activeAsset.duration_seconds}
                      isPlaying={activeVideoId === `lb:${activeAsset.id}`}
                      onPlay={() => setActiveVideoId(`lb:${activeAsset.id}`)}
                      onStop={() => setActiveVideoId(null)}
                      autoUnloadOffscreen={false}
                    />
                  ) : (
                    <img
                      src={resolveImageUrl(activeAsset.cloudinary_public_id, { width: 1600 })}
                      alt={activeAsset.alt_text ?? title}
                      className="max-h-[78vh] w-auto object-contain"
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {loadedAssets.length > 1 && (
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % loadedAssets.length)}
                  className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/50 text-[#F7F4EE] backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="mx-auto max-w-3xl text-center">
              <p className="font-serif-display text-lg text-[#F7F4EE]">{activeAsset.alt_text}</p>
              {activeAsset.caption && (
                <p className="mt-1 font-mono-meta text-xs text-[#A8A298]">
                  {activeAsset.caption}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
