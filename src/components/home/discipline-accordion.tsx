"use client";

import { ArrowUpRight, Camera, Film, Layers } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ServiceKind } from "@/modules/catalog/schema";

export interface DisciplinePanelData {
  kind: ServiceKind;
  index: string;
  title: string;
  tagline: string;
  deliverables: string[];
  logoSrc: string | null;
  logoAlt: string;
  backdropSrc: string | null;
  backdropAlt: string;
  backdropFit?: "cover" | "contain";
}

const KIND_ICONS: Record<ServiceKind, typeof Camera> = {
  photography: Camera,
  videography: Film,
  design: Layers,
};

export function DisciplineAccordion({ panels }: { panels: DisciplinePanelData[] }) {
  const [activeKind, setActiveKind] = useState<ServiceKind>("photography");

  return (
    <section
      aria-label="Studio disciplines"
      className="border-t border-[var(--hairline)] bg-[var(--black)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
          <h2 className="font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-5xl">
            What we cover
          </h2>
          <Link
            href="/services"
            className="group inline-flex min-h-[44px] items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--cyan)] transition-colors hover:text-[var(--cyan-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
          >
            <span>Browse all services</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Expanding 3-Panel Cinema Accordion */}
        <div className="flex flex-col gap-3 lg:h-[560px] lg:flex-row lg:gap-3.5">
          {panels.map((panel) => {
            const isActive = activeKind === panel.kind;
            const Icon = KIND_ICONS[panel.kind];

            return (
              <article
                key={panel.kind}
                onMouseEnter={() => setActiveKind(panel.kind)}
                onClick={() => setActiveKind(panel.kind)}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border bg-[#0B0A09] text-[#F7F4EE] transition-[flex-grow,min-height,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? "min-h-[380px] border-[#D4AF6A]/65 lg:min-h-0 lg:flex-[2.6]"
                    : "min-h-[124px] border-[var(--hairline)] hover:border-[#D4AF6A]/40 lg:min-h-0 lg:flex-[1]"
                }`}
              >
                {/* Full-bleed Photography / Film Backdrop or Studio Emblem Stage */}
                {panel.backdropSrc ? (
                  <div
                    className={`pointer-events-none absolute inset-0 overflow-hidden ${
                      panel.backdropFit === "contain"
                        ? "flex items-center justify-center bg-[#000000] px-6 pb-28 pt-14 sm:px-10 sm:pb-36"
                        : ""
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={panel.backdropSrc}
                      alt={panel.backdropAlt}
                      loading="eager"
                      decoding="async"
                      className={
                        panel.backdropFit === "contain"
                          ? `max-h-full max-w-full object-contain transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isActive
                                ? "scale-100 opacity-100"
                                : "scale-95 opacity-75 group-hover:opacity-95"
                            }`
                          : `h-full w-full object-cover object-top transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isActive
                                ? "scale-100 opacity-85 brightness-90"
                                : "scale-105 opacity-45 brightness-75 group-hover:opacity-60"
                            }`
                      }
                    />
                  </div>
                ) : (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(212,175,106,0.22),transparent_55%),linear-gradient(135deg,#171512_0%,#0B0A09_100%)]"
                  >
                    <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(235,226,210,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(235,226,210,0.16)_1px,transparent_1px)] [background-size:48px_48px]" />
                  </div>
                )}

                {/* Editorial scrim: bottom-only for crisp brand emblems, full for photos */}
                <div
                  aria-hidden="true"
                  className={
                    panel.backdropFit === "contain"
                      ? "pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/75 to-transparent"
                      : `pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                          isActive
                            ? "bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/55 to-[#0B0A09]/25"
                            : "bg-gradient-to-t from-[#0B0A09]/95 via-[#0B0A09]/65 to-[#0B0A09]/40"
                        }`
                  }
                />

                {/* Top row: index + official discipline logo when expanded */}
                <div className="relative z-10 flex items-start justify-between gap-4 p-5 sm:p-7">
                  <button
                    type="button"
                    aria-expanded={isActive}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveKind(panel.kind);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1.5 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A] backdrop-blur-md transition-colors hover:border-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{panel.index}</span>
                  </button>

                  {isActive && panel.logoSrc && panel.backdropFit !== "contain" && (
                    <div className="hidden overflow-hidden rounded-xl border border-white/15 bg-[#080808]/90 px-3 py-1.5 backdrop-blur-md sm:block">
                      <Image
                        src={panel.logoSrc}
                        alt={panel.logoAlt}
                        width={110}
                        height={44}
                        className="h-9 w-auto object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Bottom content stage */}
                <div className="relative z-10 p-5 sm:p-7 lg:p-8">
                  <h3
                    className={`font-serif-display font-medium tracking-[-0.02em] text-[#F7F4EE] transition-[font-size] duration-300 ${
                      isActive ? "text-3xl sm:text-4xl lg:text-5xl" : "text-2xl lg:text-3xl"
                    }`}
                  >
                    {panel.title}
                  </h3>

                  {isActive ? (
                    <div className="mt-3 space-y-5">
                      <p className="max-w-lg text-sm leading-relaxed text-[#F7F4EE]/85 sm:text-[15px]">
                        {panel.tagline}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {panel.deliverables.map((item) => (
                          <span
                            key={item}
                            className="inline-flex items-center rounded-full border border-white/15 bg-black/50 px-3 py-1.5 font-mono-meta text-[11px] text-[#F7F4EE]/90 backdrop-blur-md"
                          >
                            {item}
                          </span>
                        ))}
                      </div>

                      <div className="pt-1">
                        <Link
                          href={`/services/${panel.kind}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-ui inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#D4AF6A] px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0B0A09] transition-colors hover:bg-[#E6C78A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0A09]"
                        >
                          <span>Explore {panel.title}</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[#F7F4EE]/65">
                      Select to preview
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
