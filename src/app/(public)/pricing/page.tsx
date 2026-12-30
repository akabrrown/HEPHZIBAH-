import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/luxury-motion";
import { ButtonLink } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { formatGhsFromMinor } from "@/lib/money";
import { serviceKindValues, type ServiceKind } from "@/modules/catalog/schema";
import { getPublicCatalogue } from "@/modules/catalog/service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Packages & GHS Pricing Guide",
  description:
    "Clear starting packages in Ghana Cedis (GHS) for photography, videography, and graphic design in Accra, plus custom itemised quotes within one working day.",
  alternates: {
    canonical: "/pricing",
  },
};

const KIND_TITLES: Record<ServiceKind, string> = {
  photography: "Photography packages",
  videography: "Videography packages",
  design: "Graphic design packages",
};

export default async function PricingPage() {
  const { packages } = await getPublicCatalogue();

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-12 max-w-3xl border-b border-[var(--hairline)] pb-10">
        <PageHeading
          eyebrow="Transparent Rates, GHS"
          title="Packages & Pricing"
          description="Packages below show starting coverage in Ghana Cedis. Once you submit a booking request, we confirm an itemised quote for your exact hours, travel outside Accra, or extra deliverables, frozen while your quote is valid."
        />
      </div>

      {packages.length === 0 ? (
        <Reveal className="mt-10 rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-8">
          <h2 className="font-serif-display text-2xl font-medium text-[var(--white)]">
            Pricing by custom quote
          </h2>
          <p className="mt-2 text-sm text-[var(--grey)]">
            Tell us about your event or design deadline and we will send an itemised quote within one working day.
          </p>
          <div className="mt-6">
            <ButtonLink href="/book" variant="cyan">
              Request a custom quote
            </ButtonLink>
          </div>
        </Reveal>
      ) : (
        <div className="space-y-16">
          {serviceKindValues.map((kind) => {
            const kindPkgs = packages.filter((p) => p.service_kind === kind);
            if (kindPkgs.length === 0) return null;

            return (
              <section key={kind}>
                <Reveal className="mb-7">
                  <h2 className="font-serif-display text-3xl font-medium text-[var(--white)] sm:text-4xl">
                    {KIND_TITLES[kind]}
                  </h2>
                </Reveal>
                <StaggerGroup className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                  {kindPkgs.map((pkg) => (
                    <StaggerItem key={pkg.id}>
                      <article className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-7 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--cyan)]/55 hover:shadow-[var(--card-shadow)]">
                        <div>
                          <div className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] pb-4">
                            <p className="font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[var(--cyan)]">
                              {pkg.service_name}
                            </p>
                            {pkg.duration_hours && (
                              <span className="rounded-full border border-[var(--hairline)] bg-[var(--black)] px-3 py-1 font-mono-meta text-[11px] text-[var(--white)]">
                                {pkg.duration_hours} hrs
                              </span>
                            )}
                          </div>

                          <h3 className="mt-4 font-serif-display text-2xl font-medium text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                            {pkg.name}
                          </h3>

                          <p className="mt-3 font-serif-display text-4xl font-semibold tracking-tight text-[var(--cyan)]">
                            {formatGhsFromMinor(pkg.price_minor, pkg.currency)}
                          </p>

                          {pkg.summary && (
                            <p className="mt-3 text-sm leading-relaxed text-[var(--grey)]">
                              {pkg.summary}
                            </p>
                          )}

                          <ul className="mt-6 space-y-2.5 border-t border-[var(--hairline)] pt-5 text-sm">
                            {pkg.deliverables.map((d) => (
                              <li key={d} className="flex items-start gap-2.5 text-[var(--white)]/90">
                                <Check
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cyan)]"
                                  aria-hidden="true"
                                />
                                <span>{d}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-8 pt-2">
                          <ButtonLink
                            href={`/book?kind=${kind}&service=${pkg.service_id}&package=${pkg.id}`}
                            variant="cyan"
                            className="w-full justify-center"
                          >
                            Book with this package
                          </ButtonLink>
                        </div>
                      </article>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              </section>
            );
          })}
        </div>
      )}

      <Reveal className="mt-20 border-t border-[var(--hairline)] pt-12">
        <div className="grid gap-6 md:grid-cols-2 lg:gap-8">
          <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-7">
            <h2 className="mb-4 font-serif-display text-2xl font-medium text-[var(--white)]">
              What can adjust a quote
            </h2>
            <ul className="space-y-3 text-sm text-[var(--grey)]">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--cyan)]" aria-hidden="true" />
                <span>Extra hours beyond the package window or multi-day ceremonies</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--cyan)]" aria-hidden="true" />
                <span>Locations outside Greater Accra requiring crew travel and lodging</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--cyan)]" aria-hidden="true" />
                <span>Additional camera operators, printed photobooks, or rush turnarounds</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-7">
            <div>
              <h2 className="mb-3 font-serif-display text-2xl font-medium text-[var(--white)]">
                Need a custom quote?
              </h2>
              <p className="text-sm leading-relaxed text-[var(--grey)]">
                Choose &ldquo;Not sure yet&rdquo; in the booking form and describe your brief. We will send an itemised quote you can share with family or finance teams.
              </p>
            </div>
            <div className="mt-6">
              <ButtonLink href="/book" variant="secondary" className="w-full justify-center">
                Request a custom quote
              </ButtonLink>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
