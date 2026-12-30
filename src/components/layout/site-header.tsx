"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buildWhatsAppUrl } from "@/lib/dates";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { LUXURY_EASE, LUXURY_SPRINGS } from "@/components/motion/luxury-motion";
import { BrandLogo } from "@/components/ui/brand-logo";
import { SocialLinks } from "@/components/ui/social-links";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface NavLinkItem {
  href: string;
  label: string;
  hint?: string;
}

type DesktopNavItem =
  | { type: "link"; href: string; label: string }
  | { type: "group"; id: string; label: string; children: NavLinkItem[] };

const DESKTOP_NAV: DesktopNavItem[] = [
  { type: "link", href: "/", label: "Home" },
  {
    type: "group",
    id: "work",
    label: "Work",
    children: [
      { href: "/portfolio", label: "Portfolio", hint: "Photography, films and design" },
      { href: "/services", label: "Services", hint: "Disciplines and event coverage" },
      { href: "/pricing", label: "Pricing", hint: "GHS packages and custom quotes" },
    ],
  },
  {
    type: "group",
    id: "studio",
    label: "Studio",
    children: [
      { href: "/about", label: "About", hint: "Our Accra crew and workflow" },
      { href: "/testimonials", label: "Client Stories", hint: "Verified client reviews" },
      { href: "/faq", label: "FAQ", hint: "Dates, deposits and delivery" },
    ],
  },
  { type: "link", href: "/client-access", label: "Client Access" },
  { type: "link", href: "/contact", label: "Contact" },
];

const NAV_LINKS: NavLinkItem[] = [
  { href: "/", label: "Home" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/services", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/testimonials", label: "Client Stories" },
  { href: "/client-access", label: "Client Access" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

function isNavItemActive(pathname: string, href: string): boolean {
  const pathOnly = pathname.split("?")[0] || "/";
  return href === "/"
    ? pathOnly === "/"
    : pathOnly === href || pathOnly.startsWith(`${href}/`);
}

export function SiteHeader({
  businessName,
  whatsappE164,
  instagramUrl,
  tiktokUrl,
}: {
  businessName: string;
  whatsappE164: string;
  instagramUrl?: string;
  tiktokUrl?: string;
}) {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useFocusTrap(drawerRef, menuOpen);

  useEffect(() => {
    setMenuOpen(false);
    setOpenGroup(null);
  }, [pathname]);

  useEffect(() => {
    if (!openGroup) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenGroup(null);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openGroup]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setMenuOpen(false);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
    document.body.style.overflow = "";
  }, [menuOpen]);

  const whatsappUrl = buildWhatsAppUrl(
    whatsappE164,
    `Hello ${businessName}, I am visiting ${pathname} and would like to ask about a booking.`
  );

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-300 ${
        scrolled
          ? "border-[var(--hairline)] bg-[var(--header-bg)] shadow-[0_12px_36px_-20px_rgba(0,0,0,0.65)]"
          : "border-transparent bg-[var(--black)]/85"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 transition-[padding] duration-300 sm:px-6 lg:px-8 ${
          scrolled ? "py-2.5" : "py-3.5 sm:py-4"
        }`}
      >
        <Link
          href="/"
          aria-label={businessName}
          className="inline-flex min-h-[44px] items-center text-[var(--white)] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]"
        >
          <BrandLogo variant="auto" size="md" priority />
        </Link>

        <nav ref={navRef} aria-label="Primary" className="hidden items-center gap-1 lg:flex xl:gap-2">
          {DESKTOP_NAV.map((item) => {
            if (item.type === "link") {
              const active = isNavItemActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`font-ui relative inline-flex min-h-[44px] items-center px-3.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    active
                      ? "text-[var(--cyan)]"
                      : "text-[var(--grey)] hover:text-[var(--white)]"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={LUXURY_SPRINGS.slider}
                      className="absolute bottom-2 left-3.5 right-3.5 h-[1.5px] rounded-full bg-[var(--cyan)]"
                    />
                  )}
                </Link>
              );
            }

            const groupActive = item.children.some((c) => isNavItemActive(pathname, c.href));
            const isOpen = openGroup === item.id;

            return (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => setOpenGroup(item.id)}
                onMouseLeave={() => setOpenGroup((prev) => (prev === item.id ? null : prev))}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() => setOpenGroup((prev) => (prev === item.id ? null : item.id))}
                  className={`font-ui relative inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 px-3.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    groupActive || isOpen
                      ? "text-[var(--cyan)]"
                      : "text-[var(--grey)] hover:text-[var(--white)]"
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                  {groupActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={LUXURY_SPRINGS.slider}
                      className="absolute bottom-2 left-3.5 right-3.5 h-[1.5px] rounded-full bg-[var(--cyan)]"
                    />
                  )}
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18, ease: LUXURY_EASE }}
                      className="absolute left-0 top-full z-50 pt-2"
                    >
                      <div className="w-64 rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-2 shadow-[var(--card-shadow)]">
                        {item.children.map((child) => {
                          const childActive = isNavItemActive(pathname, child.href);
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              aria-current={childActive ? "page" : undefined}
                              onClick={() => setOpenGroup(null)}
                              className={`flex min-h-[44px] flex-col justify-center rounded-xl px-3.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                                childActive
                                  ? "bg-[var(--cyan)]/12 text-[var(--cyan)]"
                                  : "text-[var(--white)] hover:bg-[var(--ink-3)] hover:text-[var(--cyan)]"
                              }`}
                            >
                              <span className="font-ui text-xs font-semibold uppercase tracking-[0.12em]">
                                {child.label}
                              </span>
                              {child.hint && (
                                <span className="mt-0.5 text-[11px] text-[var(--grey)]">
                                  {child.hint}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp studio desk"
            className="font-ui hidden min-h-[44px] items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)]/70 px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--white)] transition-colors duration-200 hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:inline-flex"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[var(--cyan)]" aria-hidden="true" />
            <span className="hidden md:inline">WhatsApp</span>
          </a>

          {pathname !== "/book" && (
            <Link
              href="/book"
              aria-label="Request a booking"
              className="font-ui group inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--cyan)] px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--btn-action-text)] transition-transform duration-200 hover:bg-[var(--cyan-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)] sm:px-5"
            >
              <span className="sm:hidden">Book</span>
              <span className="hidden sm:inline">Reserve Date</span>
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          )}

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-side-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rh-lines-button"
          >
            <span className="rh-lines-bar" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Luxury Obsidian Mobile Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" id="mobile-side-nav">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              className="fixed inset-0 bg-black/75 backdrop-blur-md"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />

            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Studio Navigation"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.38, ease: LUXURY_EASE }}
              className="fixed bottom-0 right-0 top-0 z-[1003] flex h-dvh w-full max-w-[390px] flex-col border-l border-[var(--hairline)] bg-[var(--black)] shadow-[-24px_0_60px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--hairline)] px-6 py-4">
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  aria-label={businessName}
                  className="inline-flex min-h-[44px] items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  <BrandLogo variant="auto" size="sm" priority />
                </Link>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMenuOpen(false)}
                  className="group flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  <X
                    className="h-5 w-5 transition-transform duration-200 group-hover:rotate-90"
                    aria-hidden="true"
                  />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-6 py-6" aria-label="Mobile Navigation Drawer">
                <ul className="divide-y divide-[var(--hairline)]">
                  {NAV_LINKS.map((item, idx) => {
                    const active = isNavItemActive(pathname, item.href);
                    const num = String(idx + 1).padStart(2, "0");
                    return (
                      <motion.li
                        key={item.href}
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.34,
                          delay: 0.06 + idx * 0.04,
                          ease: LUXURY_EASE,
                        }}
                      >
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMenuOpen(false)}
                          className="group flex min-h-[54px] items-center justify-between py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                        >
                          <div className="flex items-baseline gap-4">
                            <span className="font-mono-meta text-[11px] tracking-[0.18em] text-[var(--cyan)]">
                              {num}
                            </span>
                            <span
                              className={`font-serif-display text-3xl font-medium tracking-[-0.015em] transition-transform duration-200 group-hover:translate-x-1.5 ${
                                active
                                  ? "italic text-[var(--cyan)]"
                                  : "text-[var(--white)] group-hover:text-[var(--cyan)]"
                              }`}
                            >
                              {item.label}
                            </span>
                          </div>
                          <ArrowUpRight
                            className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                              active ? "text-[var(--cyan)]" : "text-[var(--grey)]"
                            }`}
                            aria-hidden="true"
                          />
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>

                <div className="mt-6 space-y-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-[48px] items-center justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] px-4 py-3 text-sm text-[var(--white)] transition-colors hover:border-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      <MessageCircle className="h-4 w-4 text-[var(--cyan)]" aria-hidden="true" />
                      WhatsApp Studio Desk
                    </span>
                    <span className="font-mono-meta text-[11px] text-[var(--grey)]">
                      Mon-Sat
                    </span>
                  </a>

                  <div className="flex items-center justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] px-4 py-2.5">
                    <span className="font-mono-meta text-xs uppercase tracking-[0.14em] text-[var(--grey)]">
                      Appearance
                    </span>
                    <ThemeToggle showLabel />
                  </div>
                </div>
              </nav>

              <div className="border-t border-[var(--hairline)] bg-[var(--ink-2)]/70 px-6 py-5 space-y-4">
                {pathname !== "/book" && (
                  <Link
                    href="/book"
                    onClick={() => setMenuOpen(false)}
                    className="font-ui flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--cyan)] px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--btn-action-text)] transition-colors hover:bg-[var(--cyan-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                  >
                    <span>Request a booking</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">
                    Accra, Ghana
                  </span>
                  <SocialLinks instagramUrl={instagramUrl} tiktokUrl={tiktokUrl} />
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
