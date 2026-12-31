"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import { LUXURY_EASE } from "@/components/motion/luxury-motion";

const SHOW_AFTER_PX = 420;
const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Editorial floating Back-to-Top control with scroll-progress ring.
 * Automatically appears only on pages long enough to need scrolling once the
 * visitor scrolls past 420px, and stays tucked below modals and drawers (z-30).
 */
export function BackToTop() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      const hasEnoughDepth = doc.scrollHeight > window.innerHeight * 1.35;
      const y = window.scrollY;

      if (!hasEnoughDepth || y <= SHOW_AFTER_PX) {
        setVisible(false);
        setProgress(0);
        return;
      }

      setVisible(true);
      setProgress(maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.92 }}
          transition={{ duration: 0.24, ease: LUXURY_EASE }}
          style={{ bottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
          className="group fixed right-5 z-30 inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--ink-2)]/90 text-[var(--white)] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] backdrop-blur-xl transition-[border-color,color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)] hover:text-[var(--cyan)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:right-8"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="opacity-15"
            />
            <circle
              cx="22"
              cy="22"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--cyan)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <ArrowUp
            className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
