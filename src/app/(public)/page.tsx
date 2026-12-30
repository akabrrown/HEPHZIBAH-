import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { DisciplineAccordion, type DisciplinePanelData } from "@/components/home/discipline-accordion";
import { FeaturedRingCarousel } from "@/components/home/featured-ring-carousel";
import { HeroSlideshow } from "@/components/home/hero-slideshow";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/luxury-motion";
import { resolveImageUrl } from "@/lib/media";
import { getPublicSiteSettings } from "@/modules/catalog/service";
import { getPublicHeroSlides } from "@/modules/hero-slides/service";
import { getPublicFeaturedRingFrames, getPublicTestimonials } from "@/modules/portfolio/service";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: {
    absolute: "Hephzibah Media | Photography, Film & Design Studio",
  },
  description:
    "Event and commercial photography, videography, and graphic design studio in Accra, Ghana. Explore client galleries and request a quote in minutes.",
  alternates: {
    canonical: "/",
  },
};

const SERVICE_PANELS = [
  {
    kind: "photography" as const,
    index: "01",
    title: "Photography",
    logoSrc: "/media/logo-hephzibah-photography.jpg",
    logoAlt: "Hephzibah Photography official brand logo",
    tagline: "Weddings, traditional ceremonies, funerals, corporate gatherings, and portraits.",
    deliverables: [
      "Colour-graded digital gallery",
      "Clean lighting in any venue",
      "Private client consent policy",
    ],
    caption: "EVENT & PORTRAIT, ACCRA",
  },
  {
    kind: "videography" as const,
    index: "02",
    title: "Videography",
    logoSrc: "/media/logo-hephzibah-videography.jpg",
    logoAlt: "Hephzibah Videography official brand logo",
    tagline: "Multi-camera ceremony films, music videos, and founder documentaries with clean audio.",
    deliverables: [
      "Dual-system lapel & ambient audio",
      "Graded highlight & full film cuts",
      "4K & social-ready exports",
    ],
    caption: "CINEMA & AUDIO, 4K 24FPS",
  },
  {
    kind: "design" as const,
    index: "03",
    title: "Graphic Design",
    logoSrc: null,
    logoAlt: "Hephzibah Graphic Design studio emblem",
    tagline: "Brand marks, event programmes, flyers, and social campaign sets built to deadline.",
    deliverables: [
      "CMYK print-ready PDFs with bleed",
      "Campaign kits for web & WhatsApp",
      "Vector identity master files",
    ],
    caption: "IDENTITY & PRINT, OSU",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Send your date and brief",
    body: "Pick a service, check open dates on our calendar, and share a few notes or reference links.",
  },
  {
    step: "02",
    title: "Get your quote",
    body: "We check crew availability and reply within one working day with exact GHS pricing.",
  },
  {
    step: "03",
    title: "Confirm with a deposit",
    body: "Approve your quote from your private link and pay the deposit by Mobile Money or bank transfer.",
  },
  {
    step: "04",
    title: "Shoot day and delivery",
    body: "Once your deposit is recorded, your date is locked and we deliver on the agreed schedule.",
  },
];

export default async function HomePage() {
  const [settings, ringFrames, testimonials, heroSlides] = await Promise.all([
    getPublicSiteSettings(),
    getPublicFeaturedRingFrames(12),
    getPublicTestimonials(),
    getPublicHeroSlides(),
  ]);

  const photoMatch = ringFrames.find((f) => f.collection_kind === "photography");
  const videoMatch = ringFrames.find((f) => f.collection_kind === "videography");
  const designMatch = ringFrames.find((f) => f.collection_kind === "design");

  const customPhotoCover = settings.social?.discipline_cover_photography?.trim();
  const customVideoCover = settings.social?.discipline_cover_videography?.trim();
  const customDesignCover = settings.social?.discipline_cover_design?.trim();

  const photoBackdrop = customPhotoCover
    ? resolveImageUrl(customPhotoCover, { width: 1200 })
    : photoMatch
      ? resolveImageUrl(photoMatch.cloudinary_public_id, { width: 1200 })
      : "/media/hero-wedding-landscape.jpg";

  const videoBackdrop = customVideoCover
    ? resolveImageUrl(customVideoCover, { width: 1200 })
    : videoMatch
      ? resolveImageUrl(videoMatch.cloudinary_public_id, { width: 1200 })
      : "/media/hephzibah-hero-bg.jpg";

  const designBackdrop = customDesignCover
    ? resolveImageUrl(customDesignCover, { width: 1200 })
    : designMatch
      ? resolveImageUrl(designMatch.cloudinary_public_id, { width: 1200 })
      : null;

  const disciplinePanels: DisciplinePanelData[] = SERVICE_PANELS.map((panel) => ({
    kind: panel.kind,
    index: panel.index,
    title: panel.title,
    tagline: panel.tagline,
    deliverables: panel.deliverables,
    logoSrc: panel.logoSrc,
    logoAlt: panel.logoAlt,
    backdropSrc:
      panel.kind === "photography"
        ? photoBackdrop
        : panel.kind === "videography"
          ? videoBackdrop
          : designBackdrop,
    backdropAlt:
      panel.kind === "photography"
        ? (photoMatch?.alt_text || "Hephzibah Photography wedding and event portrait")
        : panel.kind === "videography"
          ? (videoMatch?.alt_text || "Hephzibah Videography production crew and cinema gear")
          : (designMatch?.alt_text || "Hephzibah Graphic Design brand identity and print showcase"),
  }));

  return (
    <div>
      <HeroSlideshow slides={heroSlides} />

      {/* Three disciplines as expanding 3-panel cinema accordion */}
      <DisciplineAccordion panels={disciplinePanels} />

      {/* Featured portfolio 3D cylindrical ring */}
      {ringFrames.length > 0 && <FeaturedRingCarousel frames={ringFrames} />}

      {/* How booking works */}
      <section className="border-t border-[var(--hairline)] bg-[var(--ink-2)] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--cyan)]">
              Booking Process, {settings.min_lead_days}-Day Lead Time
            </p>
            <h2 className="mt-2 font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-5xl">
              From inquiry to delivery
            </h2>
          </Reveal>

          <StaggerGroup className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {HOW_IT_WORKS.map((item) => (
              <StaggerItem key={item.step}>
                <div className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--black)] p-6 transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--cyan)]/45">
                  <div>
                    <p className="font-serif-display text-4xl font-normal italic leading-none text-[var(--cyan)]/80">
                      {item.step}
                    </p>
                    <h3 className="mt-5 font-serif-display text-2xl font-medium leading-snug text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--grey)]">
                      {item.body}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Approved client testimonials */}
      {testimonials.length > 0 && (
        <section className="border-t border-[var(--hairline)] bg-[var(--black)] py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
              <div>
                <p className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--cyan)]">
                  Client Notes
                </p>
                <h2 className="mt-2 font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-5xl">
                  In their words
                </h2>
              </div>
              <Link
                href="/testimonials"
                className="group inline-flex min-h-[44px] items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--cyan)] transition-colors hover:text-[var(--cyan-hover)]"
              >
                <span>All testimonials</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Reveal>

            <StaggerGroup className="grid gap-6 md:grid-cols-3 lg:gap-8">
              {testimonials.slice(0, 3).map((t) => (
                <StaggerItem key={t.id}>
                  <blockquote className="flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-7 transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-[var(--cyan)]/45">
                    <p className="font-serif-display text-xl italic leading-relaxed text-[var(--white)] sm:text-2xl">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <footer className="mt-6 border-t border-[var(--hairline)] pt-4">
                      <p className="text-sm font-semibold text-[var(--white)]">
                        {t.author_name}
                      </p>
                      {t.author_context && (
                        <p className="mt-0.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[var(--muted-text)]">
                          {t.author_context}
                        </p>
                      )}
                    </footer>
                  </blockquote>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>
      )}
    </div>
  );
}
