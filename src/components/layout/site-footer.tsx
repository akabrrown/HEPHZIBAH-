"use client";

import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildWhatsAppUrl } from "@/lib/dates";
import { Reveal } from "@/components/motion/luxury-motion";
import { BrandLogo } from "@/components/ui/brand-logo";
import { SocialLinks } from "@/components/ui/social-links";
import type { SiteSettings } from "@/modules/catalog/schema";

const EXPLORE_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About the Studio" },
  { href: "/testimonials", label: "Client Stories" },
  { href: "/faq", label: "FAQ" },
];

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const pathname = usePathname() || "/";
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_e164,
    `Hello ${settings.business_name}, I am writing from ${pathname}.`
  );

  return (
    <footer className="relative border-t border-[var(--hairline)] bg-[var(--ink-2)] text-[var(--grey)]">
      {/* Editorial pre-footer invitation band */}
      {pathname !== "/book" && (
        <div className="border-b border-[var(--hairline)] bg-[var(--black)]">
          <Reveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8 lg:py-16">
            <div className="max-w-xl space-y-2">
              <p className="font-mono-meta text-[11px] uppercase tracking-[0.22em] text-[var(--cyan)]">
                Accra &middot; Kumasi &middot; Destination
              </p>
              <h2 className="font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-4xl lg:text-5xl">
                Have a date in mind? Let&rsquo;s craft something timeless.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/book"
                className="group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--cyan)] px-7 text-xs font-semibold uppercase tracking-[0.15em] text-[var(--btn-action-text)] transition-transform duration-200 hover:bg-[var(--cyan-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]"
              >
                <span>Request a booking</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--control-border)] px-6 text-xs font-medium uppercase tracking-[0.14em] text-[var(--white)] transition-colors duration-200 hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
              >
                <MessageCircle className="h-4 w-4 text-[var(--cyan)]" aria-hidden="true" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </Reveal>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-5 sm:col-span-2 lg:col-span-5">
            <Link
              href="/"
              className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
            >
              <BrandLogo variant="auto" size="lg" />
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-[var(--grey)]">
              Photography, cinema, and brand design from Accra. Clear packages, verified availability, and personal replies within one working day.
            </p>
            {settings.address_text && (
              <p className="flex items-start gap-2 text-xs text-[var(--grey)]">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" aria-hidden="true" />
                <span>{settings.address_text}</span>
              </p>
            )}
            <div className="pt-1">
              <SocialLinks
                instagramUrl={settings.social?.instagram}
                tiktokUrl={settings.social?.tiktok}
              />
            </div>
          </div>

          {/* Explore Column */}
          <div className="space-y-4 lg:col-span-2">
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--white)]">
              Explore
            </p>
            <ul className="space-y-1 text-sm">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[38px] items-center text-[var(--grey)] transition-colors duration-200 hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio Desk Column */}
          <div className="space-y-4 lg:col-span-3">
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--white)]">
              Studio Desk
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2.5 text-[var(--cyan)] transition-colors hover:text-[var(--cyan-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp Studio Desk</span>
                </a>
              </li>
              {settings.phone_e164 && (
                <li>
                  <a
                    href={`tel:${settings.phone_e164}`}
                    className="inline-flex min-h-[40px] items-center gap-2.5 text-[var(--white)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[var(--grey)]" aria-hidden="true" />
                    <span className="font-mono-meta text-xs">{settings.phone_e164}</span>
                  </a>
                </li>
              )}
              <li>
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="inline-flex min-h-[40px] items-center gap-2.5 break-all text-[var(--white)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[var(--grey)]" aria-hidden="true" />
                  <span>{settings.contact_email}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Policies Column */}
          <div className="space-y-4 lg:col-span-2">
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--white)]">
              Policies
            </p>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  href="/terms"
                  className="inline-flex min-h-[38px] items-center text-[var(--grey)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  Terms &amp; conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex min-h-[38px] items-center text-[var(--grey)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link
                  href="/booking-policy"
                  className="inline-flex min-h-[38px] items-center text-[var(--grey)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  Booking &amp; refunds
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[var(--hairline)] pt-7 text-xs sm:flex-row sm:items-center">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--grey)]">
            <span>
              &copy; {new Date().getFullYear()} {settings.business_name}. Act 690 governed.
            </span>
            <span className="text-[var(--hairline)]" aria-hidden="true">&middot;</span>
            <span>Powered by Codey Dev</span>
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex min-h-[40px] items-center font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[var(--grey)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
            >
              Studio Desk &middot; Admin
            </Link>
            <span className="text-[var(--hairline)]" aria-hidden="true">&middot;</span>
            <p className="font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[var(--muted-text)]">
              GMT / ACCRA
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
