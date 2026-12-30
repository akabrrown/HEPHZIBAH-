import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Camera, Film, Layers } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/luxury-motion";
import { ButtonLink } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { formatGhsFromMinor } from "@/lib/money";
import { getPublicCatalogue } from "@/modules/catalog/service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Photography, Video & Design Services",
  description:
    "Photography, videography, and graphic design services in Accra for weddings, traditional marriages, graduations, funerals, corporate events, and brands.",
  alternates: {
    canonical: "/services",
  },
};

const KIND_LABELS = {
  photography: "Photography",
  videography: "Videography",
  design: "Graphic design",
} as const;

const DISCIPLINE_ICONS = {
  photography: Camera,
  videography: Film,
  design: Layers,
} as const;

const DISCIPLINE_SPECS = {
  photography: "Still Capture, Lens Optic",
  videography: "Cinema, 4K 10-Bit Log",
  design: "Identity, Print & Digital",
} as const;

const DISCIPLINE_LOGOS = {
  photography: {
    src: "/media/logo-hephzibah-photography.jpg",
    alt: "Hephzibah Photography official brand logo",
  },
  videography: {
    src: "/media/logo-hephzibah-videography.jpg",
    alt: "Hephzibah Videography official brand logo",
  },
} as const;

export default async function ServicesHubPage() {
  const { occasions, services } = await getPublicCatalogue();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-12 max-w-3xl border-b border-[var(--hairline)] pb-10">
        <PageHeading
          eyebrow="Three Disciplines, Accra & Beyond"
          title="Services"
          description="Whether you are coordinating a family ceremony, a memorial thanksgiving, a corporate conference, or a brand launch, start from your occasion or pick a studio discipline below."
        />
      </div>

      {/* Three discipline panels */}
      <StaggerGroup className="grid gap-6 md:grid-cols-3 lg:gap-8">
        {(["photography", "videography", "design"] as const).map((kind) => {
          const kindServices = services.filter((s) => s.kind === kind);
          const Icon = DISCIPLINE_ICONS[kind];
          const logo = kind === "design" ? null : DISCIPLINE_LOGOS[kind];
          return (
            <StaggerItem key={kind}>
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--cyan)]/50 hover:shadow-[var(--card-shadow)]">
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--hairline)] bg-[#080808]">
                  {logo ? (
                    <Image
                      src={logo.src}
                      alt={logo.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-contain p-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full select-none flex-col items-center justify-center p-5 text-center text-[#F7F4EE] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF6A]/35 bg-[#D4AF6A]/10 text-[#D4AF6A]">
                        <Layers className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="font-serif-display text-2xl leading-none tracking-tight text-[#F7F4EE]">
                        Hephzibah
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="h-[1px] w-6 bg-[#D4AF6A]" aria-hidden="true" />
                        <span className="font-serif-display text-sm italic tracking-wide text-[#F7F4EE]/90">
                          Graphic Design
                        </span>
                        <span className="h-[1px] w-6 bg-[#D4AF6A]" aria-hidden="true" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <div className="mb-5 flex items-center gap-3 border-b border-[var(--hairline)] pb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="block font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--muted-text)]">
                        {DISCIPLINE_SPECS[kind]}
                      </span>
                      <span className="block font-mono-meta text-xs text-[var(--white)]">
                        {kindServices.length} Offerings
                      </span>
                    </div>
                  </div>

                  <h2 className="font-serif-display text-3xl font-medium text-[var(--white)]">
                    {KIND_LABELS[kind]}
                  </h2>

                  <ul className="mt-4 flex-1 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
                    {kindServices.length === 0 ? (
                      <li className="py-3 text-sm text-[var(--grey)]">
                        Packages for this discipline are listed in your quote after inquiry.
                      </li>
                    ) : (
                      kindServices.map((svc) => (
                        <li key={svc.id} className="flex items-baseline justify-between gap-3 py-1 text-sm">
                          <Link
                            href={`/book?kind=${kind}&service=${svc.id}`}
                            className="inline-flex min-h-[42px] items-center text-[var(--white)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                          >
                            {svc.name}
                          </Link>
                          {svc.starting_price_minor !== null && (
                            <span className="shrink-0 font-mono-meta text-xs text-[var(--cyan)]">
                              From {formatGhsFromMinor(svc.starting_price_minor)}
                            </span>
                          )}
                        </li>
                      ))
                    )}
                  </ul>

                  <div className="mt-6">
                    <ButtonLink href={`/services/${kind}`} variant="secondary" className="w-full">
                      Explore {KIND_LABELS[kind]}
                    </ButtonLink>
                  </div>
                </div>
              </article>
            </StaggerItem>
          );
        })}
      </StaggerGroup>

      {/* Occasion-led navigation */}
      <section className="mt-16 border-t border-[var(--hairline)] pt-14">
        <Reveal>
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--cyan)]">
            Occasions Covered, Ghana-Wide
          </p>
          <h2 className="mt-2 font-serif-display text-3xl font-medium text-[var(--white)] sm:text-4xl">
            Start by occasion
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--grey)]">
            For funerals and memorials: we are here to document the day with care. Pick any occasion below to open the booking form with it ready.
          </p>
        </Reveal>

        {occasions.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 text-sm text-[var(--grey)]">
            No occasion presets listed right now. Choose any discipline above to start your booking brief.
          </p>
        ) : (
          <StaggerGroup className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {occasions.map((occ) => {
              const primaryKind = occ.applies_to[0] ?? "photography";
              return (
                <StaggerItem key={occ.id}>
                  <Link
                    href={`/book?kind=${primaryKind}&occasion=${occ.id}`}
                    className="group flex min-h-[60px] items-center justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] px-5 py-3.5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    <span className="font-medium text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                      {occ.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[var(--grey)] transition-colors group-hover:text-[var(--cyan)]">
                      <span>{occ.applies_to.join(", ")}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        )}
      </section>
    </div>
  );
}
