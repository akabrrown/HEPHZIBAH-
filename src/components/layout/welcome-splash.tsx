"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LUXURY_EASE } from "@/components/motion/luxury-motion";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useFocusTrap } from "@/lib/use-focus-trap";

const SPLASH_SEEN_KEY = "hm_welcome_splash_seen_v3";

const DISCIPLINE_LINKS = [
  { href: "/services/photography", label: "Photography", index: "01" },
  { href: "/services/videography", label: "Videography", index: "02" },
  { href: "/services/design", label: "Graphic Design", index: "03" },
] as const;

export function WelcomeSplash({ businessName }: { businessName: string }) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, visible);

  useEffect(() => {
    setMounted(true);
    try {
      if (sessionStorage.getItem(SPLASH_SEEN_KEY) === "1") {
        setVisible(false);
        return;
      }
    } catch {
      // Proceed without sessionStorage persistence
    }
    setVisible(true);
  }, []);

  const dismiss = useCallback(() => {
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
    setVisible(false);
  }, []);

  useEffect(() => {
    if (!visible) return;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [visible, dismiss]);

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-splash-title"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            y: "-100%",
            opacity: 0.96,
            transition: { duration: 0.72, ease: LUXURY_EASE },
          }}
          className="fixed inset-0 z-[120] flex h-dvh w-screen flex-col justify-between overflow-hidden bg-[#0B0A09] text-[#F7F4EE]"
        >
          {/* Subtle atmospheric studio backdrop */}
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-[0.16] scale-105"
            style={{ backgroundImage: "url('/media/hephzibah-hero-bg.jpg')" }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0A09]/85 via-[#0B0A09]/65 to-[#0B0A09]/95"
            aria-hidden="true"
          />

          {/* Top Bar: Minimal studio mark + Skip / Close */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: LUXURY_EASE }}
            className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 sm:py-7 lg:px-10"
          >
            <span className="font-ui text-[10px] font-semibold uppercase tracking-[0.26em] text-[#D4AF6A] sm:text-xs">
              Visual Studio, Accra
            </span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Enter website"
              className="font-ui group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F7F4EE]/85 backdrop-blur-md transition-colors hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
            >
              <span>Skip</span>
              <X className="h-3.5 w-3.5 transition-transform duration-200 group-hover:rotate-90" aria-hidden="true" />
            </button>
          </motion.div>

          {/* Center Editorial Stage */}
          <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 text-center sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.14, ease: LUXURY_EASE }}
              className="mb-6 sm:mb-8"
            >
              <BrandLogo variant="dark" size="lg" priority />
            </motion.div>

            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.85, delay: 0.24, ease: LUXURY_EASE }}
              className="mb-6 h-[1px] w-20 origin-center bg-[#D4AF6A]/80 sm:w-28"
            />

            <motion.h2
              id="welcome-splash-title"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.3, ease: LUXURY_EASE }}
              className="font-serif-display text-4xl font-medium leading-[1.02] tracking-[-0.025em] text-[#F7F4EE] sm:text-6xl lg:text-7xl"
            >
              {businessName}
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.42, ease: LUXURY_EASE }}
              className="mt-4 max-w-lg font-serif-display text-lg italic leading-relaxed text-[#A8A298] sm:mt-5 sm:text-2xl"
            >
              Photography, videography, and graphic design from our studio in Accra.
            </motion.p>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.54, ease: LUXURY_EASE }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3.5 sm:mt-11"
            >
              <button
                type="button"
                onClick={dismiss}
                className="font-ui group inline-flex min-h-[50px] cursor-pointer items-center gap-2 rounded-full bg-[#D4AF6A] px-8 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B0A09] shadow-[0_14px_34px_-12px_rgba(212,175,106,0.6)] transition-[background-color,transform] duration-200 hover:bg-[#E6C78A] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A09]"
              >
                <span>Enter Studio</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </button>

              <Link
                href="/book"
                onClick={dismiss}
                className="font-ui inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/25 bg-white/5 px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-[#F7F4EE] backdrop-blur-md transition-colors duration-200 hover:border-[#D4AF6A] hover:text-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
              >
                Reserve a Date
              </Link>
            </motion.div>
          </div>

          {/* Bottom Discipline Rail */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.62, ease: LUXURY_EASE }}
            className="relative z-10 border-t border-white/10"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-white/10 px-2 sm:px-8 lg:px-10">
              {DISCIPLINE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={dismiss}
                  className="group flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-2 py-3.5 text-center transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF6A] sm:flex-row sm:gap-3 sm:py-5"
                >
                  <span className="font-mono-meta text-[10px] tracking-[0.2em] text-[#D4AF6A]">
                    {item.index}
                  </span>
                  <span className="font-serif-display text-base font-medium text-[#F7F4EE]/90 transition-colors group-hover:text-[#D4AF6A] sm:text-xl">
                    {item.label}
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
