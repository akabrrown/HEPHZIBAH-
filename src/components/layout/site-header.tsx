"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { buildWhatsAppUrl } from "@/lib/dates";
import { resolveImageUrl } from "@/lib/media";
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

type MegaGroupId = "work" | "studio";

type DesktopNavItem =
  | { type: "link"; href: string; label: string }
  | { type: "group"; id: MegaGroupId; label: string; children: NavLinkItem[] };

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

const STUDIO_UTILITY_LINKS: NavLinkItem[] = [
  {
    href: "/client-access",
    label: "Client Access Portal",
    hint: "Recover your private gallery or quote link",
  },
  {
    href: "/booking-policy",
    label: "Booking & Refunds",
    hint: "Deposit schedule and rescheduling terms",
  },
  {
    href: "/privacy",
    label: "Privacy Policy",
    hint: "Data protection and media consent",
  },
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
  disciplineCovers,
}: {
  businessName: string;
  whatsappE164: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  disciplineCovers?: {
    photography?: string;
    videography?: string;
    design?: string;
  };
}) {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<MegaGroupId | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useFocusTrap(drawerRef, menuOpen);

  const hasFullBleedHero =
    pathname === "/" || (pathname.startsWith("/portfolio/") && pathname !== "/portfolio");
  const isTransparentOverHero = hasFullBleedHero && !scrolled && openGroup === null && !menuOpen;

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpenGroup(null);
    }, 130);
  }, [cancelCloseTimer]);

  useEffect(() => {
    return () => cancelCloseTimer();
  }, [cancelCloseTimer]);

  useEffect(() => {
    setMenuOpen(false);
    setOpenGroup(null);
  }, [pathname]);

  useEffect(() => {
    if (!openGroup) return;
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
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
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);

      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
        scrollStopTimerRef.current = null;
      }

      if (y <= 36) {
        setHeaderHidden(false);
        return;
      }

      setHeaderHidden(true);
      scrollStopTimerRef.current = setTimeout(() => {
        setHeaderHidden(false);
        scrollStopTimerRef.current = null;
      }, 220);
    };

    setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
        scrollStopTimerRef.current = null;
      }
    };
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

  const disciplinePreviews = [
    {
      href: "/portfolio?kind=photography",
      label: "Photography",
      sub: "Weddings, portraits & events",
      image: disciplineCovers?.photography
        ? resolveImageUrl(disciplineCovers.photography, { width: 480 })
        : "/media/logo-hephzibah-photography.jpg",
    },
    {
      href: "/portfolio?kind=videography",
      label: "Videography",
      sub: "Cinema films & reels",
      image: disciplineCovers?.videography
        ? resolveImageUrl(disciplineCovers.videography, { width: 480 })
        : "/media/logo-hephzibah-videography.jpg",
    },
    {
      href: "/portfolio?kind=design",
      label: "Graphic Design",
      sub: "Identities, flyers & print",
      image: disciplineCovers?.design
        ? resolveImageUrl(disciplineCovers.design, { width: 480 })
        : "/media/logo-hephzibah-design.jpg",
    },
  ];

  const activeMegaGroup = DESKTOP_NAV.find(
    (item): item is Extract<DesktopNavItem, { type: "group" }> =>
      item.type === "group" && item.id === openGroup
  );

  const headerPositionClass = hasFullBleedHero ? "fixed inset-x-0 top-0" : "sticky top-0";
  const headerSurfaceClass =
    openGroup !== null
      ? "border-[var(--hairline)] bg-[var(--header-bg)] backdrop-blur-2xl shadow-[0_16px_44px_-22px_rgba(0,0,0,0.65)]"
      : scrolled
        ? "border-[var(--hairline)] bg-[var(--black)]/45 backdrop-blur-xl shadow-[0_12px_36px_-22px_rgba(0,0,0,0.55)]"
        : "border-transparent bg-transparent shadow-none";

  const isHeaderHidden = headerHidden && !menuOpen && openGroup === null;

  return (
    <>
      <header
        ref={headerRef}
        onMouseLeave={scheduleClose}
        onMouseEnter={cancelCloseTimer}
        onFocusCapture={() => setHeaderHidden(false)}
        className={`${headerPositionClass} z-40 border-b transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${headerSurfaceClass} ${
          isHeaderHidden ? "-translate-y-full pointer-events-none" : "translate-y-0"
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
            className="inline-flex min-h-[44px] items-center transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--black)]"
          >
            <BrandLogo variant={isTransparentOverHero ? "dark" : "auto"} size="md" priority />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex xl:gap-2">
            {DESKTOP_NAV.map((item) => {
              if (item.type === "link") {
                const active = isNavItemActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onMouseEnter={() => setOpenGroup(null)}
                    className={`font-ui relative inline-flex min-h-[44px] items-center px-3.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                      active
                        ? isTransparentOverHero
                          ? "text-[#D4AF6A]"
                          : "text-[var(--cyan)]"
                        : isTransparentOverHero
                          ? "text-[#F7F4EE]/85 hover:text-white"
                          : "text-[var(--grey)] hover:text-[var(--white)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={LUXURY_SPRINGS.slider}
                        className={`absolute bottom-2 left-3.5 right-3.5 h-[1.5px] rounded-full ${
                          isTransparentOverHero ? "bg-[#D4AF6A]" : "bg-[var(--cyan)]"
                        }`}
                      />
                    )}
                  </Link>
                );
              }

              const groupActive = item.children.some((c) => isNavItemActive(pathname, c.href));
              const isOpen = openGroup === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  aria-controls={`mega-menu-${item.id}`}
                  onMouseEnter={() => {
                    cancelCloseTimer();
                    setOpenGroup(item.id);
                  }}
                  onClick={() => setOpenGroup((prev) => (prev === item.id ? null : item.id))}
                  className={`font-ui relative inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 px-3.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    groupActive || isOpen
                      ? isTransparentOverHero
                        ? "text-[#D4AF6A]"
                        : "text-[var(--cyan)]"
                      : isTransparentOverHero
                        ? "text-[#F7F4EE]/85 hover:text-white"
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
                      className={`absolute bottom-2 left-3.5 right-3.5 h-[1.5px] rounded-full ${
                        isTransparentOverHero ? "bg-[#D4AF6A]" : "bg-[var(--cyan)]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle
              className={
                isTransparentOverHero
                  ? "border-white/25 bg-transparent text-[#F7F4EE] hover:border-[#D4AF6A] hover:text-[#D4AF6A]"
                  : "bg-transparent"
              }
            />

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp studio desk"
              className={`font-ui hidden min-h-[44px] items-center gap-2 rounded-full border px-4 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:inline-flex ${
                isTransparentOverHero
                  ? "border-white/25 bg-transparent text-[#F7F4EE] hover:border-[#D4AF6A] hover:text-[#D4AF6A]"
                  : "border-[var(--hairline)] bg-transparent text-[var(--white)] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
              }`}
            >
              <MessageCircle
                className={`h-3.5 w-3.5 ${isTransparentOverHero ? "text-[#D4AF6A]" : "text-[var(--cyan)]"}`}
                aria-hidden="true"
              />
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
              className={`rh-lines-button ${isTransparentOverHero ? "text-[#F7F4EE]" : ""}`}
            >
              <span className="rh-lines-bar" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Full-Width Desktop Editorial Mega Menu */}
        <AnimatePresence>
          {activeMegaGroup && (
            <motion.div
              id={`mega-menu-${activeMegaGroup.id}`}
              key={activeMegaGroup.id}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: LUXURY_EASE }}
              onMouseEnter={cancelCloseTimer}
              onMouseLeave={scheduleClose}
              className="hidden border-t border-[var(--hairline)] bg-[var(--header-bg)] backdrop-blur-2xl lg:block"
            >
              <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-6 py-8 lg:px-8">
                {activeMegaGroup.id === "work" ? (
                  <>
                    {/* Col 1: Primary Work Links */}
                    <div className="col-span-4 space-y-2 border-r border-[var(--hairline)] pr-6">
                      <p className="font-mono-meta pb-2 text-[10px] uppercase tracking-[0.18em] text-[var(--muted-text)]">
                        Explore Work
                      </p>
                      {activeMegaGroup.children.map((child) => {
                        const childActive = isNavItemActive(pathname, child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setOpenGroup(null)}
                            className={`group flex items-center justify-between rounded-xl px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                              childActive
                                ? "bg-[var(--cyan)]/10 text-[var(--cyan)]"
                                : "hover:bg-[var(--ink-2)]"
                            }`}
                          >
                            <div>
                              <p className="font-serif-display text-lg font-medium text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                                {child.label}
                              </p>
                              {child.hint && (
                                <p className="mt-0.5 text-xs text-[var(--grey)]">{child.hint}</p>
                              )}
                            </div>
                            <ArrowUpRight
                              className="h-4 w-4 shrink-0 text-[var(--grey)] transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cyan)]"
                              aria-hidden="true"
                            />
                          </Link>
                        );
                      })}
                    </div>

                    {/* Col 2: Visual Discipline Jump Links */}
                    <div className="col-span-4 space-y-2 border-r border-[var(--hairline)] pr-6">
                      <p className="font-mono-meta pb-2 text-[10px] uppercase tracking-[0.18em] text-[var(--muted-text)]">
                        By Discipline
                      </p>
                      {disciplinePreviews.map((disc) => (
                        <Link
                          key={disc.href}
                          href={disc.href}
                          onClick={() => setOpenGroup(null)}
                          className="group flex items-center gap-3.5 rounded-xl p-2 transition-colors hover:bg-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                        >
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--hairline)] bg-[#0A0908]">
                            <img
                              src={disc.image}
                              alt=""
                              aria-hidden="true"
                              className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                              {disc.label}
                            </p>
                            <p className="truncate text-xs text-[var(--grey)]">{disc.sub}</p>
                          </div>
                        </Link>
                      ))}
                    </div>

                    {/* Col 3: Visual Feature Callout */}
                    <div className="col-span-4 flex flex-col justify-between">
                      <Link
                        href="/book"
                        onClick={() => setOpenGroup(null)}
                        className="group block overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                      >
                        <div className="aspect-[16/9] w-full overflow-hidden bg-[#0A0908]">
                          <img
                            src="/media/hero-wedding-landscape.jpg"
                            alt="Hephzibah Media featured wedding photography"
                            className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3 p-4">
                          <div>
                            <p className="font-serif-display text-base font-medium text-[var(--white)]">
                              Planning a date?
                            </p>
                            <p className="text-xs text-[var(--grey)]">
                              Check live availability &amp; request a quote
                            </p>
                          </div>
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cyan)] text-[var(--btn-action-text)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Col 1: Inside the Studio */}
                    <div className="col-span-4 space-y-2 border-r border-[var(--hairline)] pr-6">
                      <p className="font-mono-meta pb-2 text-[10px] uppercase tracking-[0.18em] text-[var(--muted-text)]">
                        Inside Hephzibah
                      </p>
                      {activeMegaGroup.children.map((child) => {
                        const childActive = isNavItemActive(pathname, child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setOpenGroup(null)}
                            className={`group flex items-center justify-between rounded-xl px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                              childActive
                                ? "bg-[var(--cyan)]/10 text-[var(--cyan)]"
                                : "hover:bg-[var(--ink-2)]"
                            }`}
                          >
                            <div>
                              <p className="font-serif-display text-lg font-medium text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                                {child.label}
                              </p>
                              {child.hint && (
                                <p className="mt-0.5 text-xs text-[var(--grey)]">{child.hint}</p>
                              )}
                            </div>
                            <ArrowUpRight
                              className="h-4 w-4 shrink-0 text-[var(--grey)] transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cyan)]"
                              aria-hidden="true"
                            />
                          </Link>
                        );
                      })}
                    </div>

                    {/* Col 2: Client Services & Policies */}
                    <div className="col-span-4 space-y-2 border-r border-[var(--hairline)] pr-6">
                      <p className="font-mono-meta pb-2 text-[10px] uppercase tracking-[0.18em] text-[var(--muted-text)]">
                        Client Services
                      </p>
                      {STUDIO_UTILITY_LINKS.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpenGroup(null)}
                          className="group flex items-center justify-between rounded-xl px-3.5 py-3 transition-colors hover:bg-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                        >
                          <div>
                            <p className="text-sm font-medium text-[var(--white)] transition-colors group-hover:text-[var(--cyan)]">
                              {item.label}
                            </p>
                            {item.hint && (
                              <p className="mt-0.5 text-xs text-[var(--grey)]">{item.hint}</p>
                            )}
                          </div>
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-[var(--grey)] transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cyan)]"
                            aria-hidden="true"
                          />
                        </Link>
                      ))}
                    </div>

                    {/* Col 3: Direct Studio Desk */}
                    <div className="col-span-4 flex flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-5">
                      <div>
                        <p className="font-serif-display text-xl font-medium text-[var(--white)]">
                          Accra Studio Desk
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--grey)]">
                          Mon–Sat, 9:00am – 6:00pm GMT. Quotes and crew availability confirmed within one working day.
                        </p>
                      </div>
                      <div className="mt-5 space-y-2.5">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpenGroup(null)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--black)] px-4 text-xs font-medium text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                        >
                          <MessageCircle className="h-4 w-4 text-[var(--cyan)]" aria-hidden="true" />
                          <span>Message on WhatsApp</span>
                        </a>
                        <Link
                          href="/contact"
                          onClick={() => setOpenGroup(null)}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 text-xs font-medium text-[var(--cyan)] underline underline-offset-4 hover:opacity-85"
                        >
                          <span>Or send a direct enquiry</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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

    <AnimatePresence>
      {openGroup && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: LUXURY_EASE }}
          onClick={() => setOpenGroup(null)}
          aria-hidden="true"
          className="fixed inset-0 z-30 hidden bg-black/45 backdrop-blur-[2px] lg:block"
        />
      )}
    </AnimatePresence>
    </>
  );
}
