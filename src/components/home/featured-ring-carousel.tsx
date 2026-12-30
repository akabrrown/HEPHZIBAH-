"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, MoveHorizontal, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { resolveImageUrl } from "@/lib/media";
import type { FeaturedRingFrame } from "@/modules/portfolio/repository";

function normalizeAngleDeg(deg: number): number {
  const mod = ((deg % 360) + 360) % 360;
  return mod > 180 ? mod - 360 : mod;
}

export function FeaturedRingCarousel({ frames }: { frames: FeaturedRingFrame[] }) {
  const count = frames.length;
  const stepAngle = count > 0 ? 360 / count : 360;

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(1100);
  const [rotation, setRotation] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Refs for buttery 60fps requestAnimationFrame loop without re-binding listeners
  const rotationRef = useRef(0);
  const velocityRef = useRef(0);
  const targetRotationRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const lastPointerXRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    pausedRef.current = userPaused || hoverPaused;
  }, [userPaused, hoverPaused]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setStageWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Main animation loop: smooth auto-spin, drag inertia, and button-step easing
  useEffect(() => {
    if (count <= 1) return;
    let rafId = 0;

    const tick = (now: number) => {
      const prev = lastTimeRef.current ?? now;
      const dt = Math.min((now - prev) / 1000, 0.05);
      lastTimeRef.current = now;

      let next = rotationRef.current;
      let changed = false;

      if (!isDraggingRef.current) {
        if (targetRotationRef.current !== null) {
          const diff = targetRotationRef.current - next;
          if (Math.abs(diff) < 0.08) {
            next = targetRotationRef.current;
            targetRotationRef.current = null;
          } else {
            next += diff * Math.min(1, dt * 8.5);
          }
          changed = true;
        } else if (Math.abs(velocityRef.current) > 0.04) {
          next += velocityRef.current;
          velocityRef.current *= Math.pow(0.06, dt);
          changed = true;
        } else if (!pausedRef.current && !reducedMotionRef.current) {
          // Gentle clockwise studio turntable spin (~7.5 deg/sec)
          next -= 7.5 * dt;
          changed = true;
        }
      }

      if (changed) {
        rotationRef.current = next;
        setRotation(next);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [count]);

  const stepBy = useCallback(
    (direction: 1 | -1) => {
      if (count <= 1) return;
      velocityRef.current = 0;
      const base = targetRotationRef.current ?? rotationRef.current;
      const snappedIndex = Math.round(base / stepAngle);
      const nextTarget = (snappedIndex + direction) * stepAngle;
      if (reducedMotionRef.current) {
        rotationRef.current = nextTarget;
        targetRotationRef.current = null;
        setRotation(nextTarget);
      } else {
        targetRotationRef.current = nextTarget;
      }
    },
    [count, stepAngle]
  );

  // Responsive card dimensions & cylindrical 3D radius
  const geometry = useMemo(() => {
    const safeCount = Math.max(count, 4);
    const isMobile = stageWidth < 640;
    const isTablet = stageWidth >= 640 && stageWidth < 1024;
    const cardW = isMobile ? 176 : isTablet ? 216 : 252;
    const cardH = isMobile ? 242 : isTablet ? 296 : 344;
    const gap = isMobile ? 24 : isTablet ? 36 : 48;
    const minRadius = Math.round((cardW + gap) / (2 * Math.tan(Math.PI / safeCount)));
    const radius = isMobile
      ? Math.min(Math.max(minRadius, 240), 340)
      : isTablet
        ? Math.min(Math.max(minRadius, 340), 460)
        : Math.min(Math.max(minRadius, 440), 580);
    const perspective = isMobile ? 1050 : isTablet ? 1300 : 1550;
    return { cardW, cardH, radius, perspective };
  }, [count, stageWidth]);

  // Determine which frame is currently closest to the front (0 deg)
  const activeIndex = useMemo(() => {
    if (count === 0) return 0;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i += 1) {
      const dist = Math.abs(normalizeAngleDeg(i * stepAngle + rotation));
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }, [count, rotation, stepAngle]);

  const activeFrame = frames[activeIndex] ?? frames[0];

  if (!activeFrame || count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured studio photography 3D ring"
      className="relative overflow-x-clip border-t border-[var(--hairline)] bg-[var(--black)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <h2 className="font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-5xl">
            Selected work in 360°
          </h2>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--muted-text)] sm:inline-flex">
              <MoveHorizontal className="h-3.5 w-3.5 text-[var(--cyan)]" aria-hidden="true" />
              <span>Drag to spin</span>
            </span>
            <Link
              href="/portfolio"
              className="group inline-flex min-h-[44px] items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--cyan)] transition-colors hover:text-[var(--cyan-hover)]"
            >
              <span>View all work</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>

      {/* 3D Cylindrical Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            stepBy(-1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            stepBy(1);
          }
        }}
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
        onFocusCapture={() => setHoverPaused(true)}
        onBlurCapture={() => setHoverPaused(false)}
        onPointerDown={(e) => {
          isDraggingRef.current = true;
          setDragging(true);
          targetRotationRef.current = null;
          velocityRef.current = 0;
          lastPointerXRef.current = e.clientX;
          dragDistanceRef.current = 0;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!isDraggingRef.current) return;
          const dx = e.clientX - lastPointerXRef.current;
          lastPointerXRef.current = e.clientX;
          dragDistanceRef.current += Math.abs(dx);
          const degDelta = dx * 0.24;
          rotationRef.current += degDelta;
          velocityRef.current = degDelta * 0.85;
          setRotation(rotationRef.current);
        }}
        onPointerUp={(e) => {
          if (!isDraggingRef.current) return;
          isDraggingRef.current = false;
          setDragging(false);
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={() => {
          isDraggingRef.current = false;
          setDragging(false);
        }}
        style={{
          perspective: `${geometry.perspective}px`,
          height: `${geometry.cardH + 92}px`,
        }}
        className={`relative mx-auto flex w-full max-w-[1440px] select-none items-center justify-center overflow-hidden touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Subtle studio floor ring guide */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-1/2 h-24 w-[82%] max-w-[780px] -translate-x-1/2 rounded-[100%] border border-[var(--hairline)] opacity-55"
        />

        {/* Rotating 3D Cylinder */}
        <div
          style={{
            width: `${geometry.cardW}px`,
            height: `${geometry.cardH}px`,
            transformStyle: "preserve-3d",
            transform: `translateZ(-${Math.round(geometry.radius * 0.22)}px) rotateY(${rotation}deg)`,
          }}
          className="relative will-change-transform"
        >
          {frames.map((frame, i) => {
            const cardAngle = i * stepAngle;
            const relDeg = normalizeAngleDeg(cardAngle + rotation);
            const facing = (Math.cos((relDeg * Math.PI) / 180) + 1) / 2; // 1 = front, 0 = back
            const isFront = i === activeIndex;
            const cardOpacity = 0.26 + 0.74 * Math.pow(facing, 1.35);
            const cardScale = 0.91 + 0.09 * facing;
            const brightness = 0.58 + 0.42 * facing;

            return (
              <div
                key={frame.id}
                style={{
                  position: "absolute",
                  inset: 0,
                  transformStyle: "preserve-3d",
                  transform: `rotateY(${cardAngle}deg) translateZ(${geometry.radius}px) scale(${cardScale.toFixed(3)})`,
                  opacity: Number(cardOpacity.toFixed(3)),
                  filter: `brightness(${brightness.toFixed(2)})`,
                  backfaceVisibility: "visible",
                }}
                className="will-change-transform"
              >
                <Link
                  href={`/portfolio/${frame.collection_slug}`}
                  draggable={false}
                  onClick={(e) => {
                    if (dragDistanceRef.current > 8) {
                      e.preventDefault();
                    }
                  }}
                  aria-label={`Open ${frame.collection_title} collection`}
                  className={`group relative block h-full w-full overflow-hidden rounded-2xl border bg-[var(--ink-2)] shadow-[var(--card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    isFront
                      ? "border-[var(--cyan)]/80"
                      : "border-[var(--hairline)]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveImageUrl(frame.cloudinary_public_id, { width: 720 })}
                    alt={frame.alt_text || frame.collection_title}
                    draggable={false}
                    loading={i < 4 ? "eager" : "lazy"}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
                  />

                  <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                    <span className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[#D4AF6A]">
                      {frame.occasion_name ?? frame.collection_kind}
                    </span>
                    <span className="mt-1 block truncate font-serif-display text-base font-medium leading-tight text-[#F7F4EE] sm:text-lg">
                      {frame.collection_title}
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Frame Caption HUD + Controls */}
      <div className="mx-auto mt-6 max-w-7xl px-4 sm:mt-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-5 border-t border-[var(--hairline)] pt-6 sm:flex-row sm:items-center">
          <div role="status" aria-live="polite" className="min-w-0">
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[var(--cyan)]">
              {String(activeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
              {"  "}
              {activeFrame.occasion_name ?? activeFrame.collection_kind}
            </p>
            <p className="mt-1 truncate font-serif-display text-xl font-medium text-[var(--white)] sm:text-2xl">
              {activeFrame.collection_title}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2" role="group" aria-label="3D ring controls">
              <button
                type="button"
                onClick={() => stepBy(1)}
                aria-label="Rotate ring to previous photo"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--control-border)] bg-[var(--ink-2)] text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-pressed={userPaused}
                  aria-label={userPaused ? "Resume 3D ring rotation" : "Pause 3D ring rotation"}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--control-border)] bg-[var(--ink-2)] text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  {userPaused ? (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => stepBy(-1)}
                aria-label="Rotate ring to next photo"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--control-border)] bg-[var(--ink-2)] text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ButtonLink href={`/portfolio/${activeFrame.collection_slug}`} variant="secondary">
              <span>Open collection</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>

            <ButtonLink href="/portfolio" variant="primary">
              <span>View full portfolio</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
