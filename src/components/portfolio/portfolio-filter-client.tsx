"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, LayoutGrid, List } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LUXURY_EASE, LUXURY_SPRINGS } from "@/components/motion/luxury-motion";
import { Button } from "@/components/ui/button";
import { PortfolioTile } from "@/components/ui/portfolio-tile";
import { resolveImageUrl } from "@/lib/media";
import { serviceKindValues, type Occasion, type ServiceKind } from "@/modules/catalog/schema";
import type { PortfolioItem } from "@/modules/portfolio/schema";

type IndexView = "gallery" | "index";

export function PortfolioFilterClient({
  items,
  occasions,
}: {
  items: PortfolioItem[];
  occasions: Occasion[];
}) {
  const router = useRouter();
  const pathname = usePathname() || "/portfolio";
  const searchParams = useSearchParams();
  const [layoutMode, setLayoutMode] = useState<IndexView>("gallery");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const rawKind = searchParams.get("kind");
  const activeKind = serviceKindValues.includes(rawKind as ServiceKind)
    ? (rawKind as ServiceKind)
    : undefined;
  const activeOccasion = searchParams.get("occasion")?.trim() || undefined;

  const filteredOccasions = useMemo(() => {
    if (!activeKind) return occasions;
    return occasions.filter((occ) => occ.applies_to.includes(activeKind));
  }, [occasions, activeKind]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (activeKind && item.kind !== activeKind) return false;
      if (activeOccasion && item.occasion_slug !== activeOccasion) return false;
      return true;
    });
  }, [items, activeKind, activeOccasion]);

  const activePreviewItem = useMemo(() => {
    if (filteredItems.length === 0) return null;
    return filteredItems.find((i) => i.id === hoveredId) ?? filteredItems[0]!;
  }, [filteredItems, hoveredId]);

  function updateFilter(kind?: string, occasion?: string) {
    const params = new URLSearchParams();
    if (kind) params.set("kind", kind);
    if (occasion) params.set("occasion", occasion);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <>
      <div className="mt-8 space-y-5 border-y border-[var(--hairline)] py-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Sliding Discipline Pill Tabs */}
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] p-1"
            role="group"
            aria-label="Filter by discipline"
          >
            <button
              type="button"
              aria-pressed={!activeKind}
              onClick={() => updateFilter(undefined, activeOccasion)}
              className={`font-ui relative inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-4 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                !activeKind
                  ? "text-[var(--btn-action-text)]"
                  : "text-[var(--grey)] hover:text-[var(--white)]"
              }`}
            >
              {!activeKind && (
                <motion.span
                  layoutId="portfolio-kind-pill"
                  transition={LUXURY_SPRINGS.slider}
                  className="absolute inset-0 rounded-full bg-[var(--cyan)]"
                />
              )}
              <span className="relative z-10">All work</span>
            </button>

            {serviceKindValues.map((k) => {
              const active = activeKind === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFilter(k, activeOccasion)}
                  className={`font-ui relative inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-4 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    active
                      ? "text-[var(--btn-action-text)]"
                      : "text-[var(--grey)] hover:text-[var(--white)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="portfolio-kind-pill"
                      transition={LUXURY_SPRINGS.slider}
                      className="absolute inset-0 rounded-full bg-[var(--cyan)]"
                    />
                  )}
                  <span className="relative z-10">{k}</span>
                </button>
              );
            })}
          </div>

          {/* Gallery vs Editorial Split-Screen Index Toggle */}
          <div
            className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] p-1"
            role="group"
            aria-label="Collection display mode"
          >
            {(
              [
                { id: "gallery", label: "Gallery", icon: LayoutGrid },
                { id: "index", label: "Editorial Index", icon: List },
              ] as const
            ).map((mode) => {
              const active = layoutMode === mode.id;
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLayoutMode(mode.id)}
                  className={`font-ui relative inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    active
                      ? "text-[var(--btn-action-text)]"
                      : "text-[var(--grey)] hover:text-[var(--white)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="portfolio-layout-pill"
                      transition={LUXURY_SPRINGS.slider}
                      className="absolute inset-0 rounded-full bg-[var(--cyan)]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Occasion Chips */}
        {filteredOccasions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by occasion">
            <span className="font-ui mr-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-text)]">
              Occasion
            </span>
            <button
              type="button"
              aria-pressed={!activeOccasion}
              onClick={() => updateFilter(activeKind, undefined)}
              className={`font-ui inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-3.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                !activeOccasion
                  ? "border-[var(--cyan)] bg-[var(--cyan)]/15 text-[var(--cyan)]"
                  : "border-[var(--hairline)] text-[var(--grey)] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
              }`}
            >
              All
            </button>
            {filteredOccasions.map((occ) => (
              <button
                key={occ.id}
                type="button"
                aria-pressed={activeOccasion === occ.slug}
                onClick={() => updateFilter(activeKind, occ.slug)}
                className={`font-ui inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-3.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                  activeOccasion === occ.slug
                    ? "border-[var(--cyan)] bg-[var(--cyan)]/15 text-[var(--cyan)]"
                    : "border-[var(--hairline)] text-[var(--grey)] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }`}
              >
                {occ.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <h2 className="sr-only">Portfolio Collections</h2>
      <p className="sr-only" role="status" aria-live="polite">
        Showing {filteredItems.length} {filteredItems.length === 1 ? "collection" : "collections"}
        {activeKind ? ` in ${activeKind}` : ""}
        {activeOccasion ? ` for ${activeOccasion}` : ""}.
      </p>

      {filteredItems.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-[var(--hairline)] bg-[var(--ink-2)] p-10 text-center">
          <p className="font-serif-display text-2xl font-medium text-[var(--white)]">
            No collections match this filter yet
          </p>
          <p className="mt-2 text-sm text-[var(--grey)]">
            Not every client chooses public display. Clear your filter or ask our desk for private samples matching your occasion.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button type="button" variant="secondary" onClick={() => updateFilter()}>
              Clear filters
            </Button>
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {layoutMode === "gallery" ? (
            <motion.div
              key={`gallery-${activeKind ?? "all"}-${activeOccasion ?? "all"}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: LUXURY_EASE }}
              className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
            >
              {filteredItems.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: LUXURY_EASE }}
                >
                  <PortfolioTile item={item} />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key={`index-${activeKind ?? "all"}-${activeOccasion ?? "all"}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: LUXURY_EASE }}
              className="mt-10 grid items-start gap-10 lg:grid-cols-12"
            >
              {/* Left: Editorial Numbered Index List */}
              <ul className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] lg:col-span-7">
                {filteredItems.map((item, idx) => {
                  const active = activePreviewItem?.id === item.id;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/portfolio/${item.slug}`}
                        onMouseEnter={() => setHoveredId(item.id)}
                        onFocus={() => setHoveredId(item.id)}
                        className="group flex min-h-[82px] items-center justify-between gap-4 py-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono-meta text-xs tracking-[0.18em] text-[var(--cyan)]">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <h3
                              className={`truncate font-serif-display text-2xl font-medium transition-transform duration-300 group-hover:translate-x-2 sm:text-4xl ${
                                active
                                  ? "italic text-[var(--cyan)]"
                                  : "text-[var(--white)] group-hover:text-[var(--cyan)]"
                              }`}
                            >
                              {item.title}
                            </h3>
                            <p className="mt-1 font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--muted-text)]">
                              {item.occasion_name ?? item.kind}
                              {item.location_text ? ` / ${item.location_text}` : ""}
                              {item.media_count ? ` / ${item.media_count} Frames` : ""}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--grey)] transition-colors group-hover:border-[var(--cyan)] group-hover:bg-[var(--cyan)] group-hover:text-[var(--btn-action-text)]">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* Right: Sticky Live Crossfading Editorial Preview (Desktop) */}
              <div className="sticky top-28 hidden lg:col-span-5 lg:block">
                {activePreviewItem && (
                  <Link
                    href={`/portfolio/${activePreviewItem.slug}`}
                    className="group block overflow-hidden rounded-3xl border border-[var(--hairline)] bg-[var(--ink-2)] shadow-[var(--card-shadow)]"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--black)]">
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={activePreviewItem.id}
                          src={resolveImageUrl(
                            activePreviewItem.cover_asset?.type === "video_embed"
                              ? activePreviewItem.cover_asset.poster_public_id
                              : activePreviewItem.cover_asset?.cloudinary_public_id,
                            { width: 1200 }
                          )}
                          alt={activePreviewItem.title}
                          initial={{ opacity: 0, scale: 1.06 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.45, ease: LUXURY_EASE }}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      </AnimatePresence>
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-6">
                        <p className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[#D4AF6A]">
                          {activePreviewItem.media_count ?? 0} Frames
                        </p>
                        <p className="mt-1 font-serif-display text-3xl font-medium text-[#F7F4EE]">
                          {activePreviewItem.title}
                        </p>
                      </div>
                    </div>
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </>
  );
}
