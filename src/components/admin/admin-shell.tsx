"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  FileText,
  GalleryHorizontalEnd,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LUXURY_EASE, LUXURY_SPRINGS } from "@/components/motion/luxury-motion";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandLogo } from "@/components/ui/brand-logo";
import { BackToTop } from "@/components/ui/back-to-top";
import type { AdminScope } from "@/lib/auth";
import { useFocusTrap } from "@/lib/use-focus-trap";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group: "Overview" | "Operations" | "Showcase" | "Studio";
  scope?: AdminScope;
}

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, group: "Operations", scope: "bookings" },
  { href: "/admin/calendar", label: "Calendar", icon: Calendar, group: "Operations", scope: "bookings" },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox, group: "Operations", scope: "bookings" },
  { href: "/admin/portfolio", label: "Portfolio", icon: Images, group: "Showcase", scope: "content" },
  { href: "/admin/hero-slides", label: "Hero Slides", icon: GalleryHorizontalEnd, group: "Showcase", scope: "content" },
  { href: "/admin/content", label: "Content", icon: FileText, group: "Showcase", scope: "content" },
  { href: "/admin/settings", label: "Settings", icon: Settings, group: "Studio", scope: "settings" },
  { href: "/admin/team", label: "Team", icon: Users, group: "Studio", scope: "team" },
];

const NAV_GROUPS: Array<NavItem["group"]> = ["Overview", "Operations", "Showcase", "Studio"];

export function AdminShell({
  displayName,
  scopes,
  children,
}: {
  displayName: string;
  scopes: AdminScope[];
  children: ReactNode;
}) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  useFocusTrap(drawerRef, drawerOpen);

  const visibleNav = ADMIN_NAV.filter((item) => !item.scope || scopes.includes(item.scope));

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/admin/auth/sign-out", { method: "POST" });
      router.push("/admin/sign-in");
      router.refresh();
    } catch {
      router.push("/admin/sign-in");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  function isActive(href: string) {
    return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  }

  const sidebarContent = (mobile = false) => (
    <div className="flex h-full flex-col justify-between">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
        <Link
          href="/admin"
          onClick={() => mobile && setDrawerOpen(false)}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
        >
          <BrandLogo variant="auto" size="sm" />
          <span className="whitespace-nowrap rounded-full border border-[var(--hairline)] bg-[var(--black)] px-2.5 py-0.5 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--cyan)]">
            Desk
          </span>
        </Link>
        {mobile && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--black)] text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Grouped navigation */}
      <nav
        aria-label={mobile ? "Mobile admin navigation" : "Admin sidebar navigation"}
        className="flex-1 overflow-y-auto px-3.5 py-5 space-y-5"
      >
        {NAV_GROUPS.map((group) => {
          const items = visibleNav.filter((item) => item.group === group);
          if (items.length === 0) return null;

          return (
            <div key={group} className="space-y-1">
              <p className="font-ui px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted-text)]">
                {group}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => mobile && setDrawerOpen(false)}
                        className={`font-ui relative flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-[13px] font-medium tracking-[0.02em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                          active
                            ? "text-[var(--btn-action-text)]"
                            : "text-[var(--grey)] hover:bg-[var(--black)]/60 hover:text-[var(--white)]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={mobile ? "admin-mobile-active" : "admin-sidebar-active"}
                            transition={LUXURY_SPRINGS.slider}
                            className="absolute inset-0 rounded-xl bg-[var(--cyan)] shadow-[0_8px_22px_-12px_rgba(212,175,106,0.55)]"
                          />
                        )}
                        <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="relative z-10 truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Bottom account & actions */}
      <div className="border-t border-[var(--hairline)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--ink-3)]/45 px-3.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[var(--white)]">{displayName}</p>
            <p className="truncate font-mono-meta text-[10px] uppercase tracking-[0.14em] text-[var(--muted-text)]">
              {scopes.length} {scopes.length === 1 ? "Scope" : "Scopes"}
            </p>
          </div>
          <ThemeToggle className="h-11 w-11 min-h-[44px] min-w-[44px] px-0 py-0" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--black)]/50 px-3 text-xs font-medium text-[var(--grey)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
          >
            <span>Public Site</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--black)]/50 px-3 text-xs font-medium text-[var(--white)] transition-colors hover:border-[var(--red)] hover:text-[var(--red)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{signingOut ? "Exiting..." : "Sign out"}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--black)] text-[var(--white)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--cyan)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--btn-action-text)]"
      >
        Skip to main content
      </a>

      {/* Desktop Sticky Left Sidebar */}
      <aside
        aria-label="Admin sidebar"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-[var(--hairline)] bg-[var(--ink-2)] lg:block"
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: LUXURY_EASE }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Admin Navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.34, ease: LUXURY_EASE }}
              className="fixed bottom-0 left-0 top-0 z-10 w-[280px] max-w-[85vw] border-r border-[var(--hairline)] bg-[var(--ink-2)] shadow-[24px_0_60px_rgba(0,0,0,0.55)]"
            >
              {sidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile / Tablet Header Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--header-bg)] px-4 py-2.5 backdrop-blur-xl sm:px-6 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-label="Open admin sidebar"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
            >
              <BrandLogo variant="auto" size="sm" />
              <span className="rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] px-2 py-0.5 font-mono-meta text-[10px] uppercase tracking-[0.16em] text-[var(--cyan)]">
                Desk
              </span>
            </Link>
          </div>
          <ThemeToggle />
        </header>

        <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </main>
        <BackToTop />
      </div>
    </div>
  );
}
