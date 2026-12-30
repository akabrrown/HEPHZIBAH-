import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileText,
  GalleryHorizontalEnd,
  Images,
  Inbox,
  Mail,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { resolveAdminPageSession } from "@/components/admin/page-guard";
import { RetryOutboxButton } from "@/components/admin/retry-outbox-button";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/motion/luxury-motion";
import { formatAccraDateTime, formatDisplayDate, formatRelativeAgeHours } from "@/lib/dates";
import { formatGhsFromMinor } from "@/lib/money";
import { getAdminDashboardSummary } from "@/modules/admin/service";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = (await resolveAdminPageSession())!;
  const data = await getAdminDashboardSummary(admin);
  const canBookings = admin.scopes.includes("bookings");
  const canContent = admin.scopes.includes("content");
  const canSettings = admin.scopes.includes("settings");
  const canTeam = admin.scopes.includes("team");

  const pendingQuoteTotal = data.quotesWaiting.reduce((sum, q) => sum + q.total_minor, 0);
  const depositDueTotal = data.depositsAwaited.reduce((sum, d) => sum + d.deposit_minor, 0);

  const todayFormatted = new Intl.DateTimeFormat("en-GH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Accra",
  }).format(new Date());

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <Reveal className="flex flex-col justify-between gap-4 border-b border-[var(--hairline)] pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--cyan)]">
            {todayFormatted}
          </p>
          <h1 className="font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-4xl">
            Studio Dashboard
          </h1>
          <p className="text-sm text-[var(--grey)]">
            Signed in as {admin.displayName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canBookings && (
            <Link
              href="/admin/bookings"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--cyan)] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--btn-action-text)] transition-colors hover:bg-[var(--cyan-hover)]"
            >
              <span>All Bookings</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          {canContent && (
            <Link
              href="/admin/hero-slides"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] px-4 text-xs font-medium text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
            >
              <GalleryHorizontalEnd className="h-3.5 w-3.5 text-[var(--cyan)]" aria-hidden="true" />
              <span>Hero Slides</span>
            </Link>
          )}
          {canContent && (
            <Link
              href="/admin/portfolio"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--ink-2)] px-4 text-xs font-medium text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
            >
              <Images className="h-3.5 w-3.5 text-[var(--cyan)]" aria-hidden="true" />
              <span>Portfolio</span>
            </Link>
          )}
        </div>
      </Reveal>

      {canBookings ? (
        <>
          {/* 4-Column KPI Metric Row */}
          <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StaggerItem>
              <Link
                href="/admin/bookings?status=new"
                className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)]/55 hover:shadow-[var(--card-shadow)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">
                    Needs Reply
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]">
                    <Inbox className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-serif-display text-4xl font-semibold tabular-nums text-[var(--white)]">
                    {data.needsReply.length}
                  </p>
                  <p className="mt-1 text-xs text-[var(--grey)]">
                    {data.needsReply.length === 0 ? "Inbox cleared" : "New booking requests"}
                  </p>
                </div>
              </Link>
            </StaggerItem>

            <StaggerItem>
              <Link
                href="/admin/bookings?status=quoted"
                className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)]/55 hover:shadow-[var(--card-shadow)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">
                    Pending Quotes
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-serif-display text-4xl font-semibold tabular-nums text-[var(--white)]">
                    {data.quotesWaiting.length}
                  </p>
                  <p className="mt-1 font-mono-meta text-xs text-[var(--cyan)]">
                    {pendingQuoteTotal > 0 ? formatGhsFromMinor(pendingQuoteTotal) : "No open quotes"}
                  </p>
                </div>
              </Link>
            </StaggerItem>

            <StaggerItem>
              <Link
                href="/admin/bookings?status=accepted"
                className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)]/55 hover:shadow-[var(--card-shadow)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">
                    Awaiting Deposit
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-serif-display text-4xl font-semibold tabular-nums text-[var(--white)]">
                    {data.depositsAwaited.length}
                  </p>
                  <p className="mt-1 font-mono-meta text-xs text-[var(--cyan)]">
                    {depositDueTotal > 0 ? `${formatGhsFromMinor(depositDueTotal)} due` : "All settled"}
                  </p>
                </div>
              </Link>
            </StaggerItem>

            <StaggerItem>
              <Link
                href="/admin/calendar"
                className="group flex h-full flex-col justify-between rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--cyan)]/55 hover:shadow-[var(--card-shadow)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-meta text-[11px] uppercase tracking-[0.16em] text-[var(--grey)]">
                    Next 7 Days
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]">
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-serif-display text-4xl font-semibold tabular-nums text-[var(--white)]">
                    {data.thisWeek.length}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--grey)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--cyan)]" aria-hidden="true" />
                    <span>
                      {data.medianFirstResponseHours !== null
                        ? `Median reply ${data.medianFirstResponseHours} hrs`
                        : "Confirmed shoots"}
                    </span>
                  </p>
                </div>
              </Link>
            </StaggerItem>
          </StaggerGroup>

          {/* Operational Command Grid */}
          <div className="grid gap-6 xl:grid-cols-12">
            {/* Primary Left Column */}
            <div className="space-y-6 xl:col-span-7">
              {/* Needs a reply */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
                  <div>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)]">
                      Incoming Requests
                    </h2>
                    <p className="text-xs text-[var(--grey)]">
                      New client briefs waiting for a studio quote
                    </p>
                  </div>
                  <Link
                    href="/admin/bookings?status=new"
                    className="inline-flex min-h-[44px] items-center gap-1 font-mono-meta text-xs uppercase tracking-[0.14em] text-[var(--cyan)] hover:text-[var(--cyan-hover)]"
                  >
                    <span>Inbox</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {data.needsReply.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <CheckCircle2 className="h-7 w-7 text-[var(--cyan)]/70" aria-hidden="true" />
                    <p className="mt-2.5 text-sm font-medium text-[var(--white)]">
                      All caught up
                    </p>
                    <p className="mt-1 text-xs text-[var(--grey)]">
                      No new booking requests waiting for a reply.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--hairline)]">
                    {data.needsReply.map((b) => (
                      <li key={b.id}>
                        <Link
                          href={`/admin/bookings/${b.id}`}
                          className="group flex min-h-[56px] items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-[var(--cyan)]"
                        >
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                              <span className="rounded-md border border-[var(--hairline)] bg-[var(--black)] px-2 py-0.5 font-mono-meta text-[11px] text-[var(--cyan)]">
                                {b.reference}
                              </span>
                              <span className="truncate">{b.client_name}</span>
                            </p>
                            <p className="mt-1 text-xs capitalize text-[var(--grey)]">
                              {b.kind}, {formatDisplayDate(b.event_date ?? b.deadline)}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono-meta text-xs text-[var(--muted-text)]">
                              {formatRelativeAgeHours(b.created_at)}
                            </span>
                            <ArrowUpRight className="h-4 w-4 text-[var(--grey)] group-hover:text-[var(--cyan)]" aria-hidden="true" />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* This week confirmed */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
                  <div>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)]">
                      Upcoming Confirmed Shoots
                    </h2>
                    <p className="text-xs text-[var(--grey)]">
                      Locked dates scheduled over the next 7 days
                    </p>
                  </div>
                  <Link
                    href="/admin/calendar"
                    className="inline-flex min-h-[44px] items-center gap-1 font-mono-meta text-xs uppercase tracking-[0.14em] text-[var(--cyan)] hover:text-[var(--cyan-hover)]"
                  >
                    <span>Calendar</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {data.thisWeek.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Calendar className="h-7 w-7 text-[var(--muted-text)]" aria-hidden="true" />
                    <p className="mt-2.5 text-sm font-medium text-[var(--white)]">
                      Open week ahead
                    </p>
                    <p className="mt-1 text-xs text-[var(--grey)]">
                      No confirmed shoots scheduled in the next seven days.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--hairline)]">
                    {data.thisWeek.map((w) => (
                      <li key={w.id}>
                        <Link
                          href={`/admin/bookings/${w.id}`}
                          className="group flex min-h-[56px] items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-[var(--cyan)]"
                        >
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                              <span className="rounded-md border border-[var(--hairline)] bg-[var(--black)] px-2 py-0.5 font-mono-meta text-[11px] text-[var(--cyan)]">
                                {w.reference}
                              </span>
                              <span className="truncate">{w.client_name}</span>
                            </p>
                            <p className="mt-1 truncate text-xs text-[var(--grey)]">
                              {w.venue_text ?? w.venue_city ?? "Venue TBD"}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono-meta text-xs text-[var(--grey)]">
                            {w.starts_at
                              ? formatAccraDateTime(w.starts_at)
                              : formatDisplayDate(w.event_date ?? w.deadline)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Secondary Right Column */}
            <div className="space-y-6 xl:col-span-5">
              {/* Quotes waiting */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
                  <h2 className="font-serif-display text-2xl font-medium text-[var(--white)]">
                    Quotes Waiting
                  </h2>
                  <Link
                    href="/admin/bookings?status=quoted"
                    className="font-mono-meta text-xs uppercase tracking-[0.14em] text-[var(--cyan)] hover:text-[var(--cyan-hover)]"
                  >
                    View all
                  </Link>
                </div>
                {data.quotesWaiting.length === 0 ? (
                  <p className="py-6 text-sm text-[var(--grey)]">
                    No pending quotes waiting on client approval.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--hairline)]">
                    {data.quotesWaiting.map((q) => (
                      <li key={q.id}>
                        <Link
                          href={`/admin/bookings/${q.id}`}
                          className="group flex min-h-[52px] items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                              {q.client_name}
                            </p>
                            <p className="font-mono-meta text-xs text-[var(--cyan)]">
                              {formatGhsFromMinor(q.total_minor)}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono-meta text-[11px] text-[var(--muted-text)]">
                            Exp {formatDisplayDate(q.valid_until)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Deposits awaited */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
                  <h2 className="font-serif-display text-2xl font-medium text-[var(--white)]">
                    Deposits Awaited
                  </h2>
                  <Link
                    href="/admin/bookings?status=accepted"
                    className="font-mono-meta text-xs uppercase tracking-[0.14em] text-[var(--cyan)] hover:text-[var(--cyan-hover)]"
                  >
                    Accepted
                  </Link>
                </div>
                {data.depositsAwaited.length === 0 ? (
                  <p className="py-6 text-sm text-[var(--grey)]">
                    No accepted bookings awaiting a deposit.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--hairline)]">
                    {data.depositsAwaited.map((d) => (
                      <li key={d.id}>
                        <Link
                          href={`/admin/bookings/${d.id}`}
                          className="group flex min-h-[52px] items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                              {d.client_name}
                            </p>
                            <p className="font-mono-meta text-xs text-[var(--cyan)]">
                              Due {formatGhsFromMinor(d.deposit_minor)}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono-meta text-[11px] text-[var(--muted-text)]">
                            {formatDisplayDate(d.event_date)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Email Outbox Health */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[var(--cyan)]" aria-hidden="true" />
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)]">
                      Email Outbox
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono-meta text-[10px] uppercase tracking-[0.14em] ${
                      data.emailProblems.length === 0
                        ? "border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]"
                        : "border border-[var(--red)]/50 bg-[var(--red)]/10 text-[var(--red)]"
                    }`}
                  >
                    {data.emailProblems.length === 0
                      ? "Healthy"
                      : `${data.emailProblems.length} Issue${data.emailProblems.length === 1 ? "" : "s"}`}
                  </span>
                </div>

                {data.emailProblems.length === 0 ? (
                  <p className="py-5 text-sm text-[var(--grey)]">
                    All queued client notifications delivered cleanly.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[var(--hairline)]">
                    {data.emailProblems.map((e) => (
                      <li
                        key={e.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-medium text-[var(--white)]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--red)]" aria-hidden="true" />
                            <span className="truncate">
                              {e.template} to {e.to_email}
                            </span>
                          </p>
                          {e.last_error && (
                            <p className="mt-0.5 text-xs text-[var(--grey)]">{e.last_error}</p>
                          )}
                        </div>
                        <RetryOutboxButton outboxId={e.id} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {canContent && (
            <>
              <Link
                href="/admin/portfolio"
                className="group rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[var(--cyan)]"
              >
                <Images className="h-5 w-5 text-[var(--cyan)]" aria-hidden="true" />
                <h2 className="mt-4 font-serif-display text-2xl font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                  Portfolio
                </h2>
                <p className="mt-1 text-sm text-[var(--grey)]">
                  Upload galleries, videos, and featured commissions.
                </p>
              </Link>
              <Link
                href="/admin/hero-slides"
                className="group rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[var(--cyan)]"
              >
                <GalleryHorizontalEnd className="h-5 w-5 text-[var(--cyan)]" aria-hidden="true" />
                <h2 className="mt-4 font-serif-display text-2xl font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                  Hero Slides
                </h2>
                <p className="mt-1 text-sm text-[var(--grey)]">
                  Manage full-screen homepage hero slides and focal points.
                </p>
              </Link>
              <Link
                href="/admin/content"
                className="group rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[var(--cyan)]"
              >
                <FileText className="h-5 w-5 text-[var(--cyan)]" aria-hidden="true" />
                <h2 className="mt-4 font-serif-display text-2xl font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                  Content &amp; Pricing
                </h2>
                <p className="mt-1 text-sm text-[var(--grey)]">
                  Edit services, packages, FAQs, and client testimonials.
                </p>
              </Link>
            </>
          )}
          {canSettings && (
            <Link
              href="/admin/settings"
              className="group rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[var(--cyan)]"
            >
              <Settings className="h-5 w-5 text-[var(--cyan)]" aria-hidden="true" />
              <h2 className="mt-4 font-serif-display text-2xl font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                Studio Settings
              </h2>
              <p className="mt-1 text-sm text-[var(--grey)]">
                Update contact details, policies, and booking rules.
              </p>
            </Link>
          )}
          {canTeam && (
            <Link
              href="/admin/team"
              className="group rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-[var(--cyan)]"
            >
              <Users className="h-5 w-5 text-[var(--cyan)]" aria-hidden="true" />
              <h2 className="mt-4 font-serif-display text-2xl font-medium text-[var(--white)] group-hover:text-[var(--cyan)]">
                Team &amp; Access
              </h2>
              <p className="mt-1 text-sm text-[var(--grey)]">
                Manage staff accounts, scopes, and MFA resets.
              </p>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
