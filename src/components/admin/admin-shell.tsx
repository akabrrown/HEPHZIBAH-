"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LUXURY_EASE, LUXURY_SPRINGS } from "@/components/motion/luxury-motion";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { BrandLogo } from "@/components/ui/brand-logo";
import type { AdminScope } from "@/lib/auth";

interface NavItem {
  href: string;
  label: string;
  scope?: AdminScope;
}

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/bookings", label: "Bookings", scope: "bookings" },
  { href: "/admin/calendar", label: "Calendar", scope: "bookings" },
  { href: "/admin/portfolio", label: "Portfolio", scope: "content" },
  { href: "/admin/hero-slides", label: "Hero Slides", scope: "content" },
  { href: "/admin/content", label: "Content", scope: "content" },
  { href: "/admin/enquiries", label: "Enquiries", scope: "bookings" },
  { href: "/admin/settings", label: "Settings", scope: "settings" },
  { href: "/admin/team", label: "Team", scope: "team" },
];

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
  const [navOpen, setNavOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const visibleNav = ADMIN_NAV.filter((item) => !item.scope || scopes.includes(item.scope));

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

  return (
    <div className="flex min-h-screen flex-col bg-[var(--black)] text-[var(--white)]">
      <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-[var(--header-bg)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
            >
              <BrandLogo variant="auto" size="sm" />
              <span className="hidden whitespace-nowrap rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] px-2.5 py-0.5 font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--cyan)] sm:inline-flex">
                Desk
              </span>
            </Link>
          </div>

          <nav aria-label="Admin sections" className="hidden items-center gap-0.5 lg:flex">
            {visibleNav.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center px-2.5 text-xs font-medium uppercase tracking-[0.1em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                    active
                      ? "text-[var(--cyan)]"
                      : "text-[var(--grey)] hover:text-[var(--white)]"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="admin-nav-active"
                      transition={LUXURY_SPRINGS.slider}
                      className="absolute bottom-2 left-2.5 right-2.5 h-[1.5px] rounded-full bg-[var(--cyan)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              target="_blank"
              className="hidden min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)]/70 px-3.5 text-xs font-medium text-[var(--grey)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:inline-flex"
            >
              <span>Site</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              aria-label={`Sign out (${displayName})`}
              title={`Signed in as ${displayName}`}
              disabled={signingOut}
              onClick={handleSignOut}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)]/70 px-3.5 text-xs font-medium text-[var(--white)] transition-colors hover:border-[var(--red)] hover:text-[var(--red)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
            <button
              type="button"
              aria-expanded={navOpen}
              aria-label="Toggle admin menu"
              onClick={() => setNavOpen((v) => !v)}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] lg:hidden"
            >
              {navOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {navOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              aria-label="Mobile admin sections"
              className="overflow-hidden border-t border-[var(--hairline)] bg-[var(--ink-2)] px-4 py-4 lg:hidden"
            >
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {visibleNav.map((item) => {
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setNavOpen(false)}
                        className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                          active
                            ? "border-[var(--cyan)] bg-[var(--black)] text-[var(--cyan)]"
                            : "border-[var(--hairline)] bg-[var(--black)]/50 text-[var(--white)] hover:border-[var(--cyan)]"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
