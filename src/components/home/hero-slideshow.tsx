"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LUXURY_EASE, LUXURY_SPRINGS } from "@/components/motion/luxury-motion";
import { resolveImageUrl } from "@/lib/media";
import type { HeroSlide } from "@/modules/hero-slides/schema";

const FALLBACK_SLIDE: HeroSlide = {
  id: "fallback-studio-hero",
  image_public_id: "/media/hephzibah-hero-bg.jpg",
  alt_text: "Hephzibah Media production team holding camera and lighting gear in Accra, Ghana",
  focal_x: 78,
  focal_y: 22,
  eyebrow_left: null,
  eyebrow_right: null,
  headline: null,
  subcopy: null,
  sort_order: 0,
  is_active: true,
  created_at: "",
  updated_at: "",
};

export interface HeroSlideshowProps {
  slides: HeroSlide[];
  defaultEyebrowLeft?: string;
  defaultEyebrowRight?: string;
  defaultHeadline?: string;
  defaultSubcopy?: string;
  compactPreview?: boolean;
}

export function HeroSlideshow({
  slides,
  defaultEyebrowLeft = "",
  defaultEyebrowRight = "",
  defaultHeadline = "Stories from Accra,\nshot with care.",
  defaultSubcopy = "Photography, videography, and graphic design for weddings, events, and brands across Ghana.",
  compactPreview = false,
}: HeroSlideshowProps) {
  const effectiveSlides = slides.length > 0 ? slides : [FALLBACK_SLIDE];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const isPaused = isHoverPaused || userPaused;

  const totalSlides = effectiveSlides.length;
  const safeIndex = activeIndex % totalSlides;
  const activeSlide = effectiveSlides[safeIndex] ?? FALLBACK_SLIDE;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [totalSlides, isPaused]);

  const leftEyebrow = activeSlide.eyebrow_left || defaultEyebrowLeft;
  const rightEyebrow = activeSlide.eyebrow_right || defaultEyebrowRight;
  const headlineText = activeSlide.headline || defaultHeadline;
  const subcopyText = activeSlide.subcopy || defaultSubcopy;

  const stageHeightClass = compactPreview
    ? "min-h-[340px] sm:min-h-[400px] rounded-[24px] border border-white/10 shadow-[0_32px_80px_-32px_rgba(0,0,0,0.75)]"
    : "min-h-[calc(100dvh-68px)] sm:min-h-[calc(100dvh-76px)] w-full";

  const wrapperClass = "w-full";

  return (
    <div className="bg-[var(--black)]">
      <div className={wrapperClass}>
        <section
          aria-roledescription="carousel"
          aria-label="Featured studio highlights"
          tabIndex={0}
          onKeyDown={(e) => {
            if (totalSlides <= 1) return;
            if (e.key === "ArrowRight") {
              e.preventDefault();
              goNext();
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              goPrev();
            }
          }}
          onMouseEnter={() => setIsHoverPaused(true)}
          onMouseLeave={() => setIsHoverPaused(false)}
          onFocusCapture={() => setIsHoverPaused(true)}
          onBlurCapture={() => setIsHoverPaused(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (totalSlides <= 1 || touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(delta) < 45) return;
            if (delta < 0) {
              goNext();
            } else {
              goPrev();
            }
          }}
          className={`relative flex flex-col justify-between overflow-hidden bg-[#0B0A09] text-[#F7F4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] ${stageHeightClass}`}
        >
          {/* Crossfading Ken Burns slides */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <AnimatePresence initial={false} mode="sync">
              <motion.img
                key={activeSlide.id}
                src={resolveImageUrl(activeSlide.image_public_id, { width: 1920 })}
                alt={activeSlide.alt_text}
                fetchPriority="high"
                decoding="sync"
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.1, ease: LUXURY_EASE }}
                style={{ objectPosition: `${activeSlide.focal_x}% ${activeSlide.focal_y}%` }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </AnimatePresence>

            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/85" />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          </div>

          {/* Top corner editorial metadata */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-9 lg:px-10">
            {leftEyebrow && (
              <p className="font-mono-meta text-[10px] uppercase tracking-[0.24em] text-[#F7F4EE]/85 sm:text-xs">
                {leftEyebrow}
              </p>
            )}
            {rightEyebrow && (
              <p className="text-right font-mono-meta text-[10px] uppercase tracking-[0.24em] text-[#F7F4EE]/85 sm:text-xs">
                {rightEyebrow}
              </p>
            )}
          </div>

          {/* Bottom editorial headline + right copy, circular Champagne Gold Book seal & controls */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-7 px-5 pb-8 pt-16 sm:px-8 sm:pb-12 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:pb-14">
            <motion.div
              key={`copy-${activeSlide.id}`}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: LUXURY_EASE }}
              className="min-w-0"
            >
              {compactPreview ? (
                <p className="max-w-[14ch] whitespace-pre-line font-serif-display text-[clamp(2rem,4.6vw,3.6rem)] font-medium leading-[0.96] tracking-[-0.025em] text-[#F7F4EE]">
                  {headlineText}
                </p>
              ) : (
                <h1 className="max-w-[14ch] whitespace-pre-line font-serif-display text-[clamp(2.75rem,6.8vw,5.6rem)] font-medium leading-[0.94] tracking-[-0.025em] text-[#F7F4EE]">
                  {headlineText}
                </h1>
              )}
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.85, delay: 0.15, ease: LUXURY_EASE }}
                className="mt-5 h-[1.5px] w-full max-w-[260px] origin-left bg-[#D4AF6A] sm:max-w-[400px]"
              />
            </motion.div>

            <div className="flex flex-col gap-6 sm:items-end lg:shrink-0">
              <div className="flex items-end justify-between gap-5 sm:justify-end sm:gap-8">
                <p className="max-w-[280px] text-left text-sm leading-relaxed text-[#F7F4EE]/90 sm:text-[15px]">
                  {subcopyText}
                </p>

                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  transition={LUXURY_SPRINGS.snappy}
                  className="shrink-0"
                >
                  <Link
                    href="/book"
                    aria-label="Book a session or project"
                    className="inline-flex h-[94px] w-[94px] flex-col items-center justify-center rounded-full bg-[#D4AF6A] font-serif-display text-lg font-semibold italic tracking-wide text-[#0B0A09] shadow-[0_14px_34px_-10px_rgba(212,175,106,0.65)] transition-colors hover:bg-[#E6C78A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A09] sm:h-[112px] sm:w-[112px] sm:text-xl"
                  >
                    <span>Book</span>
                    <ArrowUpRight className="mt-0.5 h-4 w-4 stroke-[2]" aria-hidden="true" />
                  </Link>
                </motion.div>
              </div>

              <div className="flex items-center gap-2.5 self-end" role="group" aria-label="Slideshow controls">
                {totalSlides > 1 && (
                  <button
                    type="button"
                    onClick={() => setUserPaused((p) => !p)}
                    aria-pressed={userPaused}
                    aria-label={userPaused ? "Resume slideshow" : "Pause slideshow"}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] cursor-pointer"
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
                  onClick={goPrev}
                  disabled={totalSlides <= 1}
                  aria-label="Previous slide"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-1 px-1.5" aria-label="Slide indicators">
                  {effectiveSlides.map((slide, idx) => {
                    const active = idx === safeIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Go to slide ${idx + 1} of ${totalSlides}`}
                        aria-current={active ? "true" : undefined}
                        className="inline-flex min-h-[44px] min-w-[28px] cursor-pointer items-center justify-center rounded-full px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                            active
                              ? "w-7 bg-[#D4AF6A]"
                              : "w-1.5 bg-white/45 hover:bg-white/80"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={totalSlides <= 1}
                  aria-label="Next slide"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
