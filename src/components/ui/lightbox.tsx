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

type ViewMode = "masonry" | "runway" | "justified";

const EDITORIAL_PAGE_SIZE = 24;
const CONTACT_PAGE_SIZE = 48;

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: typeof LayoutGrid }> = [
  { id: "masonry", label: "Masonry", icon: LayoutGrid },
  { id: "runway", label: "Runway", icon: GalleryHorizontalEnd },
  { id: "justified", label: "Justified", icon: Grid3X3 },
];

type SpreadEntry = {
  asset: MediaAsset;
  index: number;
  ratio: number;
};

type MasonrySection =
  | { kind: "video"; entry: SpreadEntry }
  | { kind: "columns"; columns: SpreadEntry[][] };

function getAssetRatio(
  asset: MediaAsset,
  measuredRatios: Record<string, number>
): number {
  const measured = measuredRatios[asset.id];
  if (measured && Number.isFinite(measured)) {
    return Math.min(2.4, Math.max(0.55, measured));
  }
  if (asset.width && asset.height && asset.width > 0 && asset.height > 0) {
    return Math.min(2.4, Math.max(0.55, asset.width / asset.height));
  }
  return 1.35;
}

// Curated staggered height cadences so even single-orientation shoots
// display authentic varying-height editorial masonry across all columns.
const PORTRAIT_MASONRY_RATIOS = [0.64, 1.02, 0.76, 0.88, 0.62, 1.08, 0.72, 0.94];
const LANDSCAPE_MASONRY_RATIOS = [1.48, 0.88, 1.2, 1.62, 0.96, 1.32, 0.82, 1.42];

function getMasonryDisplayRatio(naturalRatio: number, index: number): number {
  const palette =
    naturalRatio < 1.05 ? PORTRAIT_MASONRY_RATIOS : LANDSCAPE_MASONRY_RATIOS;
  return palette[index % palette.length]!;
}

/**
 * Shortest-column balanced Varying-Height Masonry builder:
 * Assigns an orientation-aware staggered aspect ratio to each card so adjacent
 * columns never line up horizontally, then packs left-to-right into whichever
 * column is currently shortest so all columns finish evenly across all screens.
 */
function buildBalancedMasonrySections(
  assets: MediaAsset[],
  measuredRatios: Record<string, number>,
  colCount: number
): MasonrySection[] {
  const safeCols = Math.max(1, Math.min(4, colCount));
  const sections: MasonrySection[] = [];
  let imageBuffer: SpreadEntry[] = [];

  const flushImages = () => {
    if (imageBuffer.length === 0) return;
    const cols: SpreadEntry[][] = Array.from({ length: safeCols }, () => []);
    const heights = new Array<number>(safeCols).fill(0);

    for (const entry of imageBuffer) {
      let shortestIdx = 0;
      for (let i = 1; i < safeCols; i++) {
        if (heights[i]! < heights[shortestIdx]!) {
          shortestIdx = i;
        }
      }
      cols[shortestIdx]!.push(entry);
      heights[shortestIdx]! += 1 / entry.ratio;
    }

    sections.push({ kind: "columns", columns: cols });
    imageBuffer = [];
  };

  assets.forEach((asset, index) => {
    const naturalRatio = getAssetRatio(asset, measuredRatios);
    if (asset.type === "video_embed" && asset.video_provider && asset.video_id) {
      flushImages();
      sections.push({ kind: "video", entry: { asset, index, ratio: naturalRatio } });
    } else {
      const displayRatio = getMasonryDisplayRatio(naturalRatio, index);
      imageBuffer.push({ asset, index, ratio: displayRatio });
    }
  });
  flushImages();

  return sections;
}

/**
 * Chronological Justified Row packer (Pixieset / Pic-Time / Flickr standard):
 * Packs photos left-to-right in exact story order until each row hits a balanced
 * aspect-ratio sum (~3.4), guaranteeing flush edges and 0% cropping.
 */
function buildJustifiedArchiveRows(
  assets: MediaAsset[],
  measuredRatios: Record<string, number>,
  targetRowRatio = 3.4
): SpreadEntry[][] {
  const rows: SpreadEntry[][] = [];
  let currentRow: SpreadEntry[] = [];
  let currentSum = 0;

  assets.forEach((asset, index) => {
    const ratio = getAssetRatio(asset, measuredRatios);
    const entry: SpreadEntry = { asset, index, ratio };

    if (
      currentRow.length > 0 &&
      (currentSum + ratio > targetRowRatio + 0.65 || currentRow.length >= 4)
    ) {
      rows.push(currentRow);
      currentRow = [entry];
      currentSum = ratio;
    } else {
      currentRow.push(entry);
      currentSum += ratio;
    }
  });

  if (currentRow.length > 0) {
    rows.push(currentRow);
  }

  return rows;
}

/**
 * MonographPlate: Uncropped native-ratio gallery plate.
 * When placed inside a flex row with `flex: "${ratio} 1 0%"`, every plate in the
 * row renders at the exact same pixel height with zero cropped edges.
 */
function MonographPlate({
  asset,
  idx,
  total,
  title,
  ratio,
  imageWidth = 1400,
  showPlateLabel = true,
  className = "",
  onMeasure,
  onOpen,
}: {
  asset: MediaAsset;
  idx: number;
  total: number;
  title: string;
  ratio: number;
  imageWidth?: number;
  showPlateLabel?: boolean;
  className?: string;
  onMeasure: (assetId: string, naturalRatio: number) => void;
  onOpen: (index: number) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const imageUrl = resolveImageUrl(
    asset.type === "video_embed" ? asset.poster_public_id : asset.cloudinary_public_id,
    { width: imageWidth }
  );
  const plateNo = String(idx + 1).padStart(2, "0");

  return (
    <motion.figure
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.55, ease: LUXURY_EASE }}
      style={{ flex: `${ratio} 1 0%` }}
      className={`group flex min-w-0 flex-col ${className}`}
    >
      <button
        type="button"
        onClick={() => onOpen(idx)}
        aria-label={`Open plate ${idx + 1} of ${total} in full screen`}
        style={{ aspectRatio: String(ratio) }}
        className="relative block w-full cursor-zoom-in overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--ink-2)] text-left transition-[border-color,box-shadow] duration-300 hover:border-[var(--cyan)]/60 hover:shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:rounded-xl"
      >
        <img
          src={imageUrl}
          alt={asset.alt_text ?? `${title} plate ${idx + 1}`}
          width={asset.width ?? 1600}
          height={asset.height ?? 1067}
          loading={idx < 6 ? "eager" : "lazy"}
          decoding="async"
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            if (naturalWidth > 0 && naturalHeight > 0) {
              onMeasure(asset.id, naturalWidth / naturalHeight);
            }
          }}
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
        />

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-[#F7F4EE] opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100 sm:right-3 sm:top-3 sm:h-9 sm:w-9"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </button>

      {showPlateLabel && (
        <figcaption className="mt-2 flex items-center justify-between gap-2 px-0.5">
          <span className="font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--muted-text)] transition-colors group-hover:text-[var(--cyan)]">
            {plateNo}
          </span>
          {asset.caption && (
            <span className="truncate text-xs text-[var(--grey)]">
              {asset.caption}
            </span>
          )}
        </figcaption>
      )}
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
  const [measuredRatios, setMeasuredRatios] = useState<Record<string, number>>({});
  const [loadingMore, setLoadingMore] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("masonry");
  const [visibleCount, setVisibleCount] = useState(EDITORIAL_PAGE_SIZE);
  const [masonryCols, setMasonryCols] = useState(3);

  useEffect(() => {
    const updateCols = () => {
      const w = window.innerWidth;
      if (w < 640) setMasonryCols(2);
      else if (w < 1024) setMasonryCols(3);
      else setMasonryCols(4);
    };
    updateCols();
    window.addEventListener("resize", updateCols, { passive: true });
    return () => window.removeEventListener("resize", updateCols);
  }, []);

  const handleMeasureRatio = useCallback((assetId: string, naturalRatio: number) => {
    const clamped = Math.min(2.4, Math.max(0.55, Math.round(naturalRatio * 1000) / 1000));
    setMeasuredRatios((prev) => {
      const existing = prev[assetId];
      if (existing !== undefined && Math.abs(existing - clamped) < 0.03) return prev;
      return { ...prev, [assetId]: clamped };
    });
  }, []);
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
    const step = viewMode === "justified" ? CONTACT_PAGE_SIZE : EDITORIAL_PAGE_SIZE;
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
    setVisibleCount(mode === "justified" ? CONTACT_PAGE_SIZE : EDITORIAL_PAGE_SIZE);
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
  const pageStep = viewMode === "justified" ? CONTACT_PAGE_SIZE : EDITORIAL_PAGE_SIZE;
  const visibleAssets = loadedAssets.slice(0, visibleCount);
  const remaining = Math.max(0, effectiveTotal - visibleAssets.length);
  const masonrySections = useMemo(
    () => buildBalancedMasonrySections(visibleAssets, measuredRatios, masonryCols),
    [visibleAssets, measuredRatios, masonryCols]
  );
  const archiveRows = useMemo(
    () => buildJustifiedArchiveRows(visibleAssets, measuredRatios),
    [visibleAssets, measuredRatios]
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
        ) : viewMode === "masonry" ? (
          <motion.div
            key="masonry-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: LUXURY_EASE }}
            className="space-y-6 sm:space-y-8"
          >
            {masonrySections.map((section, sectionIdx) => {
              if (section.kind === "video") {
                const { asset } = section.entry;
                if (!asset.video_provider || !asset.video_id) return null;
                return (
                  <figure
                    key={`masonry-video-${asset.id}`}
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

              return (
                <div
                  key={`masonry-cols-${sectionIdx}`}
                  className="flex items-start gap-3 sm:gap-4"
                >
                  {section.columns.map((col, colIdx) => (
                    <div
                      key={`col-${colIdx}`}
                      className="flex min-w-0 flex-1 flex-col gap-3 sm:gap-4"
                    >
                      {col.map((entry) => {
                        const imageUrl = resolveImageUrl(entry.asset.cloudinary_public_id, {
                          width: 1100,
                        });
                        return (
                          <figure key={entry.asset.id} className="group">
                            <button
                              type="button"
                              onClick={() => setLightboxIndex(entry.index)}
                              aria-label={`Open photo ${entry.index + 1} of ${effectiveTotal} in full screen`}
                              style={{ aspectRatio: String(entry.ratio) }}
                              className="relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-[var(--hairline)] bg-[var(--ink-2)] text-left transition-[border-color,box-shadow] duration-300 hover:border-[var(--cyan)]/60 hover:shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                            >
                              <img
                                src={imageUrl}
                                alt={entry.asset.alt_text ?? `${title} photo ${entry.index + 1}`}
                                width={entry.asset.width ?? 1200}
                                height={entry.asset.height ?? 1600}
                                loading={entry.index < 8 ? "eager" : "lazy"}
                                decoding="async"
                                onLoad={(e) => {
                                  const { naturalWidth, naturalHeight } = e.currentTarget;
                                  if (naturalWidth > 0 && naturalHeight > 0) {
                                    handleMeasureRatio(
                                      entry.asset.id,
                                      naturalWidth / naturalHeight
                                    );
                                  }
                                }}
                                className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                              />
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/65 text-[#F7F4EE] opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100"
                              >
                                <Maximize2 className="h-3.5 w-3.5" />
                              </span>
                            </button>
                            {entry.asset.caption && (
                              <figcaption className="mt-1.5 truncate px-0.5 text-xs text-[var(--grey)]">
                                {entry.asset.caption}
                              </figcaption>
                            )}
                          </figure>
                        );
                      })}
                    </div>
                  ))}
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
            className="space-y-2.5 sm:space-y-3.5"
          >
            {archiveRows.map((row, rowIdx) => {
              const rowKey = `archive-row-${rowIdx}-${row[0]?.asset.id ?? rowIdx}`;

              if (row.length === 1) {
                const only = row[0]!;
                return (
                  <div
                    key={rowKey}
                    className={only.ratio < 1.1 ? "w-1/2 sm:w-1/3 lg:w-1/4" : "w-full sm:w-2/3 lg:w-1/2"}
                  >
                    <MonographPlate
                      asset={only.asset}
                      idx={only.index}
                      total={effectiveTotal}
                      title={title}
                      ratio={only.ratio}
                      imageWidth={900}
                      showPlateLabel={false}
                      onMeasure={handleMeasureRatio}
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                  </div>
                );
              }

              if (row.length === 2) {
                return (
                  <div key={rowKey} className="flex w-full items-start gap-2.5 sm:gap-3.5">
                    {row.map((entry) => (
                      <MonographPlate
                        key={entry.asset.id}
                        asset={entry.asset}
                        idx={entry.index}
                        total={effectiveTotal}
                        title={title}
                        ratio={entry.ratio}
                        imageWidth={900}
                        showPlateLabel={false}
                        onMeasure={handleMeasureRatio}
                        onOpen={(i) => setLightboxIndex(i)}
                      />
                    ))}
                  </div>
                );
              }

              if (row.length === 3) {
                const [a, b, c] = row;
                return (
                  <div
                    key={rowKey}
                    className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3.5"
                  >
                    <MonographPlate
                      asset={a!.asset}
                      idx={a!.index}
                      total={effectiveTotal}
                      title={title}
                      ratio={a!.ratio}
                      imageWidth={900}
                      showPlateLabel={false}
                      onMeasure={handleMeasureRatio}
                      onOpen={(i) => setLightboxIndex(i)}
                    />
                    <div className="flex w-full items-start gap-2.5 sm:contents">
                      <MonographPlate
                        asset={b!.asset}
                        idx={b!.index}
                        total={effectiveTotal}
                        title={title}
                        ratio={b!.ratio}
                        imageWidth={900}
                        showPlateLabel={false}
                        onMeasure={handleMeasureRatio}
                        onOpen={(i) => setLightboxIndex(i)}
                      />
                      <MonographPlate
                        asset={c!.asset}
                        idx={c!.index}
                        total={effectiveTotal}
                        title={title}
                        ratio={c!.ratio}
                        imageWidth={900}
                        showPlateLabel={false}
                        onMeasure={handleMeasureRatio}
                        onOpen={(i) => setLightboxIndex(i)}
                      />
                    </div>
                  </div>
                );
              }

              // 4+ photos: 2-up justified pairs on mobile, single 4-up justified row on sm+
              const mid = Math.ceil(row.length / 2);
              const firstHalf = row.slice(0, mid);
              const secondHalf = row.slice(mid);
              return (
                <div
                  key={rowKey}
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3.5"
                >
                  <div className="flex w-full items-start gap-2.5 sm:contents">
                    {firstHalf.map((entry) => (
                      <MonographPlate
                        key={entry.asset.id}
                        asset={entry.asset}
                        idx={entry.index}
                        total={effectiveTotal}
                        title={title}
                        ratio={entry.ratio}
                        imageWidth={900}
                        showPlateLabel={false}
                        onMeasure={handleMeasureRatio}
                        onOpen={(i) => setLightboxIndex(i)}
                      />
                    ))}
                  </div>
                  <div className="flex w-full items-start gap-2.5 sm:contents">
                    {secondHalf.map((entry) => (
                      <MonographPlate
                        key={entry.asset.id}
                        asset={entry.asset}
                        idx={entry.index}
                        total={effectiveTotal}
                        title={title}
                        ratio={entry.ratio}
                        imageWidth={900}
                        showPlateLabel={false}
                        onMeasure={handleMeasureRatio}
                        onOpen={(i) => setLightboxIndex(i)}
                      />
                    ))}
                  </div>
                </div>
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
