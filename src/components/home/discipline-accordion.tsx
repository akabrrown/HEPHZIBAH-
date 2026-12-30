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
        <div className="flex flex-col gap-4 lg:h-[580px] lg:flex-row lg:gap-3.5">
          {panels.map((panel) => {
            const isActive = activeKind === panel.kind;
            const Icon = KIND_ICONS[panel.kind];
            const isContain = panel.backdropFit === "contain";

            return (
              <article
                key={panel.kind}
                onMouseEnter={() => setActiveKind(panel.kind)}
                onClick={() => setActiveKind(panel.kind)}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border bg-[#000000] text-[#F7F4EE] transition-[flex-grow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? "border-[#D4AF6A]/65 lg:flex-[2.6]"
                    : "border-[var(--hairline)] hover:border-[#D4AF6A]/40 lg:flex-[1]"
                }`}
              >
                {/* Full-bleed background only for photographic covers on desktop; mobile & brand emblems stack cleanly above text */}
                {!isContain && panel.backdropSrc && (
                  <>
                    <div className="pointer-events-none hidden lg:block lg:absolute lg:inset-0 lg:overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={panel.backdropSrc}
                        alt={panel.backdropAlt}
                        loading="eager"
                        decoding="async"
                        className={`h-full w-full object-cover object-top transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive
                            ? "scale-100 opacity-85 brightness-90"
                            : "scale-105 opacity-45 brightness-75 group-hover:opacity-60"
                        }`}
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none hidden lg:block lg:absolute lg:inset-0 transition-opacity duration-500 ${
                        isActive
                          ? "bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/55 to-[#0B0A09]/25"
                          : "bg-gradient-to-t from-[#0B0A09]/95 via-[#0B0A09]/65 to-[#0B0A09]/40"
                      }`}
                    />
                  </>
                )}

                {!panel.backdropSrc && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(212,175,106,0.22),transparent_55%),linear-gradient(135deg,#171512_0%,#0B0A09_100%)]"
                  >
                    <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(235,226,210,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(235,226,210,0.16)_1px,transparent_1px)] [background-size:48px_48px]" />
                  </div>
                )}

                {/* Top row: index pill + optional mini logo for photographic covers */}
                <div className="relative z-10 flex items-start justify-between gap-4 p-4 pb-2 sm:p-6 sm:pb-2">
                  <button
                    type="button"
                    aria-expanded={isActive}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveKind(panel.kind);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/15 bg-[#0B0A09]/85 px-3.5 py-1.5 font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[#D4AF6A] backdrop-blur-md transition-colors hover:border-[#D4AF6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF6A]"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{panel.index}</span>
                  </button>

                  {isActive && panel.logoSrc && !isContain && (
                    <div className="hidden overflow-hidden rounded-xl border border-white/15 bg-[#080808]/90 px-3 py-1.5 backdrop-blur-md lg:block">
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

                {/* Dedicated non-overlapping visual stage: always stacked above text on mobile/tablet, and above text for brand emblems on desktop */}
                {panel.backdropSrc && (
                  <div
                    className={`relative z-10 flex items-center justify-center overflow-hidden ${
                      isContain
                        ? isActive
                          ? "h-52 px-6 py-2 sm:h-64 lg:min-h-0 lg:flex-1 lg:px-8 lg:py-4"
                          : "h-28 px-5 py-1 sm:h-32 lg:min-h-0 lg:flex-1 lg:px-5 lg:py-4"
                        : isActive
                          ? "mx-4 mt-2 aspect-[16/10] rounded-2xl sm:mx-6 lg:hidden"
                          : "hidden"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={panel.backdropSrc}
                      alt={panel.backdropAlt}
                      loading="eager"
                      decoding="async"
                      className={
                        isContain
                          ? `max-h-full max-w-full object-contain transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isActive
                                ? "scale-100 opacity-100"
                                : "scale-95 opacity-80 group-hover:opacity-100"
                            }`
                          : "h-full w-full object-cover object-top"
                      }
                    />
                  </div>
                )}

                {/* Bottom content stage — cleanly separated below the visual with zero overlap */}
                <div
                  className={`relative z-10 p-5 sm:p-6 lg:p-7 ${
                    isContain ? "border-t border-white/10 bg-[#0B0A09]" : "bg-[#0B0A09] lg:bg-transparent"
                  }`}
                >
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
