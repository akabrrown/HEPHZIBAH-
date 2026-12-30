import type { Metadata } from "next";
import { ArrowUpRight, Layers } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { HeroSlideshow } from "@/components/home/hero-slideshow";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/luxury-motion";
import { ButtonLink } from "@/components/ui/button";
import { PortfolioTile } from "@/components/ui/portfolio-tile";
import { getPublicSiteSettings } from "@/modules/catalog/service";
import { getPublicHeroSlides } from "@/modules/hero-slides/service";
import { getPublicPortfolioList, getPublicTestimonials } from "@/modules/portfolio/service";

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
  const [settings, portfolio, testimonials, heroSlides] = await Promise.all([
    getPublicSiteSettings(),
    getPublicPortfolioList({}),
    getPublicTestimonials(),
    getPublicHeroSlides(),
  ]);

  const featuredItems = portfolio.filter((item) => item.is_featured);
  const showcase = (featuredItems.length > 0 ? featuredItems : portfolio).slice(0, 4);

  return (
    <div>
      <HeroSlideshow slides={heroSlides} />

      {/* Three disciplines as editorial monograph cards */}
      <section className="border-t border-[var(--hairline)] bg-[var(--black)] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
            <div>
              <p className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--cyan)]">
                Three Disciplines, One Studio Desk
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-5xl">
                What we cover
              </h2>
            </div>
            <Link
              href="/services"
              className="group inline-flex min-h-[44px] items-center gap-1.5 font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--cyan)] transition-colors hover:text-[var(--cyan-hover)]"
            >
              <span>Browse by occasion</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </Reveal>

          <StaggerGroup className="grid gap-6 md:grid-cols-3 lg:gap-8">
            {SERVICE_PANELS.map((panel) => (
              <StaggerItem key={panel.kind}>
                <article className="group h-full overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--cyan)]/50 hover:shadow-[var(--card-shadow)]">
                  <Link
                    href={`/services/${panel.kind}`}
                    className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--hairline)] bg-[#080808]">
                      <span className="absolute right-4 top-3.5 z-10 font-mono-meta text-[11px] tracking-[0.2em] text-[#D4AF6A]/85">
                        {panel.index}
                      </span>
                      {panel.logoSrc ? (
                        <Image
                          src={panel.logoSrc}
                          alt={panel.logoAlt}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-contain p-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] sm:p-7"
                        />
                      ) : (
                        <div className="flex h-full w-full select-none flex-col items-center justify-center p-6 text-center text-[#F7F4EE] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
                          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#D4AF6A]/35 bg-[#D4AF6A]/10 text-[#D4AF6A]">
                            <Layers className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <p className="font-serif-display text-3xl leading-none tracking-tight text-[#F7F4EE]">
                            Hephzibah
                          </p>
                          <div className="mt-2 flex items-center gap-2.5">
                            <span className="h-[1px] w-7 bg-[#D4AF6A]" aria-hidden="true" />
                            <span className="font-serif-display text-base italic tracking-wide text-[#F7F4EE]/90">
                              Graphic Design
                            </span>
                            <span className="h-[1px] w-7 bg-[#D4AF6A]" aria-hidden="true" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                      <div>
                        <p className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--muted-text)]">
                          {panel.caption}
                        </p>
                        <h3 className="mt-2 font-serif-display text-3xl font-medium text-[var(--white)] transition-colors duration-200 group-hover:text-[var(--cyan)]">
                          {panel.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[var(--grey)]">
                          {panel.tagline}
                        </p>
                        <ul className="mt-5 space-y-2 border-t border-[var(--hairline)] pt-5 text-xs text-[var(--grey)]">
                          {panel.deliverables.map((item) => (
                            <li key={item} className="flex items-center gap-2.5">
                              <span
                                className="h-1 w-1 shrink-0 rounded-full bg-[var(--cyan)]"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <span className="mt-7 inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--cyan)]">
                        <span>Explore {panel.title}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>

      {/* Featured portfolio */}
      {showcase.length > 0 && (
        <section className="border-t border-[var(--hairline)] py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
              <div>
                <p className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--cyan)]">
                  Portfolio Showcase
                </p>
                <h2 className="mt-2 font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-5xl">
                  Recent work
                </h2>
              </div>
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
            </Reveal>

            <StaggerGroup className="grid gap-6 sm:grid-cols-2 lg:gap-8">
              {showcase.map((item) => (
                <StaggerItem key={item.id}>
                  <PortfolioTile item={item} />
                </StaggerItem>
              ))}
            </StaggerGroup>

            <Reveal className="mt-10 flex justify-center sm:mt-12">
              <ButtonLink href="/portfolio" variant="secondary" className="px-8">
                <span>Show more work</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </Reveal>
          </div>
        </section>
      )}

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
