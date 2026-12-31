"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  MapPin,
  MessageCircle,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LUXURY_EASE } from "@/components/motion/luxury-motion";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  FormField,
  INPUT_CLASSES,
  SELECT_CLASSES,
  TEXTAREA_CLASSES,
} from "@/components/ui/form-field";
import { OfflineBanner } from "@/components/ui/offline-banner";
import {
  addDaysIso,
  buildWhatsAppUrl,
  getAccraTodayIso,
  getEarliestSelectableDate,
  getLatestSelectableDate,
  normalizeGhanaPhone,
} from "@/lib/dates";
import { resolveImageUrl } from "@/lib/media";
import { formatGhsFromMinor } from "@/lib/money";
import {
  serviceKindValues,
  type Occasion,
  type PackageItem,
  type Service,
  type ServiceKind,
  type SiteSettings,
} from "@/modules/catalog/schema";
import { contactMethodValues, timeOfDayValues, type ContactMethod, type TimeOfDay } from "@/modules/booking/schema";

const DRAFT_STORAGE_KEY = "hm_booking_draft_v1";

const DESIGN_FORMATS = [
  "Logo files (SVG / PNG / PDF)",
  "Print-ready flyer or poster",
  "Social media sizes (IG / WhatsApp)",
  "Invitation or memorial programme",
  "Banner or outdoor print",
];

interface DraftState {
  step: 1 | 2 | 3 | 4;
  idempotencyKey: string;
  kind: ServiceKind;
  serviceId: string;
  occasionId: string;
  occasionOther: string;
  packageId: string;
  eventDate: string;
  timeOfDay: TimeOfDay;
  venueText: string;
  venueCity: string;
  guestCount: string;
  deadline: string;
  deliverableFormats: string[];
  brief: string;
  referenceLinks: string[];
  budgetBand: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  preferredContact: ContactMethod;
  consentAccepted: boolean;
  source: string;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `hm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const FIELD_TO_STEP: Record<string, 1 | 2 | 3 | 4> = {
  kind: 1,
  serviceId: 1,
  packageId: 1,
  occasionId: 1,
  occasionOther: 1,
  eventDate: 2,
  timeOfDay: 2,
  venueCity: 2,
  venueText: 2,
  guestCount: 2,
  deadline: 2,
  deliverableFormats: 2,
  brief: 3,
  referenceLinks: 3,
  budgetBand: 3,
  clientName: 4,
  clientPhone: 4,
  clientEmail: 4,
  preferredContact: 4,
  consentAccepted: 4,
};

export function BookingWizard({
  services,
  occasions,
  packages,
  settings,
  policyVersions,
  initialUnavailableDates,
  initialKind,
  initialServiceId,
  initialPackageId,
  initialOccasionId,
  initialSource,
}: {
  services: Service[];
  occasions: Occasion[];
  packages: PackageItem[];
  settings: SiteSettings;
  policyVersions: { privacyVersion: string; termsVersion: string; bookingPolicyVersion: string };
  initialUnavailableDates: string[];
  initialKind?: ServiceKind;
  initialServiceId?: string;
  initialPackageId?: string;
  initialOccasionId?: string;
  initialSource?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qpKind = initialKind ?? searchParams.get("kind");
  const resolvedKind: ServiceKind =
    qpKind && serviceKindValues.includes(qpKind as ServiceKind)
      ? (qpKind as ServiceKind)
      : "photography";
  const resolvedServiceId = initialServiceId ?? searchParams.get("service") ?? undefined;
  const resolvedPackageId = initialPackageId ?? searchParams.get("package") ?? undefined;
  const resolvedOccasionId = initialOccasionId ?? searchParams.get("occasion") ?? undefined;
  const resolvedSource = initialSource ?? searchParams.get("ref")?.slice(0, 40) ?? undefined;

  const defaultService =
    services.find((s) => s.id === resolvedServiceId && s.kind === resolvedKind)?.id ??
    services.find((s) => s.kind === resolvedKind)?.id ??
    services[0]?.id ??
    "";

  const [hydrated, setHydrated] = useState(false);
  const [draft, setDraft] = useState<DraftState>(() => ({
    step: 1,
    idempotencyKey: createIdempotencyKey(),
    kind: resolvedKind,
    serviceId: defaultService,
    occasionId: resolvedOccasionId ?? "",
    occasionOther: "",
    packageId: resolvedPackageId ?? "",
    eventDate: "",
    timeOfDay: "morning",
    venueText: "",
    venueCity: "",
    guestCount: "",
    deadline: "",
    deliverableFormats: [],
    brief: "",
    referenceLinks: [],
    budgetBand: "",
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    preferredContact: "whatsapp",
    consentAccepted: false,
    source: resolvedSource ?? "",
  }));

  const [newLinkInput, setNewLinkInput] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<{ title: string; detail: string; failedAttempts: number } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [unavailableDates, setUnavailableDates] = useState<string[]>(initialUnavailableDates);
  const [availLoading, setAvailLoading] = useState(false);
  const [availError, setAvailError] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  // Restore saved draft from sessionStorage on refresh, unless explicit deep link params override
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DraftState>;
        const hasUrlPreselect = Boolean(qpKind || resolvedServiceId || resolvedPackageId || resolvedOccasionId);
        if (!hasUrlPreselect && parsed.kind) {
          setDraft((prev) => ({
            ...prev,
            ...parsed,
            // Never auto-tick consent from stale session unless currently ticked by user
            consentAccepted: Boolean(parsed.consentAccepted),
            idempotencyKey: parsed.idempotencyKey || prev.idempotencyKey,
          }));
        }
      }
    } catch {
      // Ignore corrupt session storage
    }
    setHydrated(true);
  }, [qpKind, resolvedServiceId, resolvedPackageId, resolvedOccasionId]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota issues
    }
  }, [draft, hydrated]);

  async function refreshAvailability() {
    setAvailLoading(true);
    setAvailError(false);
    try {
      const today = getAccraTodayIso();
      const maxDays = Math.min(Math.max(settings.max_advance_days, 60), 790);
      const firstEnd = addDaysIso(today, Math.min(maxDays, 395));
      const requests: Array<Promise<Response>> = [
        fetch(`/api/availability?from=${today}&to=${firstEnd}`),
      ];
      if (maxDays > 395) {
        const secondStart = addDaysIso(today, 396);
        const secondEnd = addDaysIso(today, maxDays);
        requests.push(fetch(`/api/availability?from=${secondStart}&to=${secondEnd}`));
      }
      const responses = await Promise.all(requests);
      if (responses.some((r) => !r.ok)) throw new Error("Availability request failed");
      const payloads = (await Promise.all(responses.map((r) => r.json()))) as Array<{ dates?: string[] }>;
      const merged = Array.from(
        new Set(payloads.flatMap((p) => (Array.isArray(p.dates) ? p.dates : [])))
      );
      setUnavailableDates(merged);
    } catch {
      setAvailError(true);
    } finally {
      setAvailLoading(false);
    }
  }

  const todayIso = getAccraTodayIso();
  const earliestDate = getEarliestSelectableDate(settings.min_lead_days);
  const latestDate = getLatestSelectableDate(settings.max_advance_days);

  const filteredServices = useMemo(
    () => services.filter((s) => s.kind === draft.kind),
    [services, draft.kind]
  );

  const filteredOccasions = useMemo(
    () => occasions.filter((o) => o.applies_to.includes(draft.kind)),
    [occasions, draft.kind]
  );

  const filteredPackages = useMemo(
    () => packages.filter((p) => p.service_id === draft.serviceId),
    [packages, draft.serviceId]
  );

  const selectedService = services.find((s) => s.id === draft.serviceId);
  const selectedPackage = packages.find((p) => p.id === draft.packageId);

  function updateDraft<K extends keyof DraftState>(key: K, val: DraftState[K]) {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setStepErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function validateStep(step: 1 | 2 | 3 | 4): Record<string, string> {
    const errs: Record<string, string> = {};
    if (step === 1) {
      if (!draft.serviceId) errs.serviceId = "Please choose a service.";
      if (draft.kind !== "design") {
        if (!draft.occasionId) {
          errs.occasionId = "Choose an occasion or pick Other.";
        } else if (draft.occasionId === "other" && draft.occasionOther.trim().length < 2) {
          errs.occasionOther = "Describe the occasion (at least 2 characters).";
        }
      }
    } else if (step === 2) {
      if (draft.kind === "design") {
        if (!draft.deadline) {
          errs.deadline = "Choose a target deadline.";
        } else if (draft.deadline < earliestDate) {
          errs.deadline = `Choose a deadline from ${earliestDate} onward.`;
        } else if (draft.deadline > latestDate) {
          errs.deadline = `Choose a deadline up to ${latestDate}.`;
        }
      } else {
        if (!draft.eventDate) {
          errs.eventDate = "Pick an event date on the calendar.";
        } else if (draft.eventDate < earliestDate) {
          errs.eventDate = `Choose a date from ${earliestDate} onward.`;
        } else if (draft.eventDate > latestDate) {
          errs.eventDate = `Choose a date up to ${latestDate}.`;
        } else if (unavailableDates.includes(draft.eventDate)) {
          errs.eventDate = "We are already booked that day. Pick another date.";
        }
        if (!draft.venueCity.trim() || draft.venueCity.trim().length < 2) {
          errs.venueCity = "Enter the town or city for your event.";
        }
        if (draft.guestCount.trim()) {
          const n = Number(draft.guestCount);
          if (!Number.isInteger(n) || n < 1 || n > 20000) {
            errs.guestCount = "Enter a whole number of guests between 1 and 20,000.";
          }
        }
      }
    } else if (step === 3) {
      if (draft.brief.trim().length < 10) {
        errs.brief = "Please tell us a bit more about the job (at least 10 characters).";
      } else if (draft.brief.trim().length > 4000) {
        errs.brief = "Please keep the brief under 4000 characters.";
      }
    } else if (step === 4) {
      if (draft.clientName.trim().length < 2) {
        errs.clientName = "Enter your full name.";
      }
      if (!normalizeGhanaPhone(draft.clientPhone)) {
        errs.clientPhone = "Enter a valid Ghana or international phone number (e.g. 024 123 4567).";
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.clientEmail.trim())) {
        errs.clientEmail = "Enter a valid email address for your quote and status link.";
      }
      if (!draft.consentAccepted) {
        errs.consentAccepted = "Tick this box to confirm you have read the Privacy Policy and Booking Policy.";
      }
    }
    return errs;
  }

  function validateFieldOnBlur(field: keyof DraftState) {
    const step = FIELD_TO_STEP[field];
    if (!step) return;
    const allErrs = validateStep(step);
    setStepErrors((prev) => {
      const next = { ...prev };
      if (allErrs[field]) {
        next[field] = allErrs[field];
      } else {
        delete next[field];
      }
      return next;
    });
  }

  function handleNext(fromStep: 1 | 2 | 3) {
    const errs = validateStep(fromStep);
    if (Object.keys(errs).length > 0) {
      setStepErrors(errs);
      return;
    }
    setStepErrors({});
    setDraft((prev) => ({ ...prev, step: (fromStep + 1) as 1 | 2 | 3 | 4 }));
    if (fromStep === 1 && draft.kind !== "design") {
      void refreshAvailability();
    }
  }

  function handleAddReferenceLink() {
    setLinkError(null);
    const trimmed = newLinkInput.trim();
    if (!trimmed) return;
    if (draft.referenceLinks.length >= 5) {
      setLinkError("You can share up to five reference links.");
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setLinkError("Links must begin with https:// or http://");
        return;
      }
      updateDraft("referenceLinks", [...draft.referenceLinks, parsed.toString()]);
      setNewLinkInput("");
    } catch {
      setLinkError("Enter a complete web address (e.g. https://instagram.com/...).");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateStep(4);
    if (Object.keys(errs).length > 0) {
      setStepErrors(errs);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        kind: draft.kind,
        serviceId: draft.serviceId,
        packageId: draft.packageId || null,
        occasionId: draft.occasionId && draft.occasionId !== "other" ? draft.occasionId : null,
        occasionOther: draft.occasionId === "other" ? draft.occasionOther.trim() : null,
        eventDate: draft.kind === "design" ? null : draft.eventDate,
        timeOfDay: draft.kind === "design" ? null : draft.timeOfDay,
        venueText: draft.venueText.trim() || null,
        venueCity: draft.venueCity.trim() || null,
        guestCount: draft.guestCount ? Number(draft.guestCount) : null,
        deadline: draft.kind === "design" ? draft.deadline : null,
        deliverableFormats: draft.kind === "design" ? draft.deliverableFormats : [],
        brief: draft.brief.trim(),
        referenceLinks: draft.referenceLinks,
        budgetBand: draft.budgetBand || null,
        clientName: draft.clientName.trim(),
        clientPhone: draft.clientPhone.trim(),
        clientEmail: draft.clientEmail.trim(),
        preferredContact: draft.preferredContact,
        consentAccepted: draft.consentAccepted,
        privacyVersion: policyVersions.privacyVersion,
        termsVersion: policyVersions.termsVersion,
        source: draft.source || null,
        website: honeypot,
      };

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": draft.idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      const body = (await res.json().catch(() => ({}))) as {
        reference?: string;
        statusUrl?: string;
        title?: string;
        detail?: string;
        code?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!res.ok) {
        if (res.status === 409 && body.code === "date_unavailable") {
          await refreshAvailability();
          setDraft((prev) => ({ ...prev, step: 2, eventDate: "" }));
          setStepErrors({
            eventDate: body.detail ?? "We are already booked that day. Pick another date.",
          });
          return;
        }
        if (body.fieldErrors) {
          const mapped: Record<string, string> = {};
          let targetStep: 1 | 2 | 3 | 4 = 4;
          for (const [k, msgs] of Object.entries(body.fieldErrors)) {
            if (msgs?.[0]) {
              mapped[k] = msgs[0];
              const ownerStep = FIELD_TO_STEP[k] ?? 4;
              if (ownerStep < targetStep) targetStep = ownerStep;
            }
          }
          setStepErrors(mapped);
          if (targetStep < 4) {
            setDraft((prev) => ({ ...prev, step: targetStep }));
          }
        }
        setSubmitError((prev) => ({
          title: body.title ?? "Could not send request",
          detail: body.detail ?? "Please check your details or try again.",
          failedAttempts: (prev?.failedAttempts ?? 0) + 1,
        }));
        return;
      }

      const ref = body.reference!;
      try {
        sessionStorage.setItem(
          `hm_booking_confirmed_${ref}`,
          JSON.stringify({
            reference: ref,
            statusUrl: body.statusUrl ?? "",
            serviceName: selectedService?.name ?? draft.kind,
            packageName: selectedPackage?.name ?? null,
            dateLabel: draft.kind === "design" ? draft.deadline : draft.eventDate,
            clientName: draft.clientName.trim(),
            clientEmail: draft.clientEmail.trim(),
          })
        );
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }

      router.push(`/book/confirmation/${encodeURIComponent(ref)}`);
    } catch {
      setSubmitError((prev) => ({
        title: "Network issue while sending",
        detail: "Your details are still saved here. Retry sending or message us on WhatsApp.",
        failedAttempts: (prev?.failedAttempts ?? 0) + 1,
      }));
    } finally {
      setSubmitting(false);
    }
  }

  const fallbackWhatsApp = buildWhatsAppUrl(
    settings.whatsapp_e164,
    `Hello ${settings.business_name}, I tried booking ${selectedService?.name ?? draft.kind} (${draft.kind === "design" ? draft.deadline : draft.eventDate}). Name: ${draft.clientName}. Brief: ${draft.brief.slice(0, 200)}`
  );

  const selectedOccasion = occasions.find((o) => o.id === draft.occasionId);

  const disciplineCovers: Record<ServiceKind, string> = {
    photography: settings.social?.discipline_cover_photography
      ? resolveImageUrl(settings.social.discipline_cover_photography, { width: 800 })
      : "/media/logo-hephzibah-photography.jpg",
    videography: settings.social?.discipline_cover_videography
      ? resolveImageUrl(settings.social.discipline_cover_videography, { width: 800 })
      : "/media/logo-hephzibah-videography.jpg",
    design: settings.social?.discipline_cover_design
      ? resolveImageUrl(settings.social.discipline_cover_design, { width: 800 })
      : "/media/logo-hephzibah-design.jpg",
  };

  const dossierPreviewImage =
    draft.kind === "photography"
      ? "/media/hero-wedding-landscape.jpg"
      : disciplineCovers[draft.kind];

  const STEPS: Array<{ num: 1 | 2 | 3 | 4; label: string }> = [
    { num: 1, label: "Service" },
    { num: 2, label: draft.kind === "design" ? "Deadline" : "Date & place" },
    { num: 3, label: "Brief" },
    { num: 4, label: "Contact" },
  ];

  const timeOfDayLabels: Record<TimeOfDay, string> = {
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    all_day: "All day",
    unsure: "Not sure yet",
  };

  return (
    <div className="space-y-8">
      <OfflineBanner />

      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        {/* LEFT COLUMN: Open Editorial Form Canvas */}
        <div className="min-w-0 space-y-8 lg:col-span-7">
          {/* Minimalist Hairline Step Bar (no boxed card wrapper) */}
          <nav aria-label="Booking steps" className="border-b border-[var(--hairline)]">
            <ol className="grid grid-cols-4 gap-1 sm:gap-2">
              {STEPS.map((st) => {
                const isCurrent = draft.step === st.num;
                const isPast = draft.step > st.num;
                return (
                  <li key={st.num}>
                    <button
                      type="button"
                      disabled={!isPast && !isCurrent}
                      aria-current={isCurrent ? "step" : undefined}
                      onClick={() => {
                        if (isPast) {
                          setStepErrors({});
                          updateDraft("step", st.num);
                        }
                      }}
                      className={`relative flex min-h-[48px] w-full items-center justify-between gap-1.5 border-b-2 px-1 pb-3 pt-1 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] sm:px-2 ${
                        isCurrent
                          ? "border-[var(--cyan)] text-[var(--white)]"
                          : isPast
                            ? "cursor-pointer border-transparent text-[var(--cyan)] hover:border-[var(--cyan)]/40"
                            : "cursor-not-allowed border-transparent text-[var(--muted-text)]"
                      }`}
                    >
                      <span className="flex min-w-0 items-baseline gap-1.5">
                        <span className="font-mono-meta text-[10px] opacity-75">
                          0{st.num}
                        </span>
                        <span className="truncate">{st.label}</span>
                      </span>
                      {isPast && (
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Error summary if API or form failed */}
          {(Object.keys(stepErrors).length > 0 || submitError) && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--red)]/70 bg-[var(--ink-2)] p-4 text-sm sm:p-5"
            >
              <div className="flex items-start gap-2.5 font-semibold text-[var(--red)]">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p>{submitError ? submitError.title : "Check the highlighted fields below"}</p>
                  {submitError && (
                    <p className="mt-1 font-normal text-[var(--white)]">{submitError.detail}</p>
                  )}
                </div>
              </div>
              {submitError && (
                <div className="mt-3 border-t border-[var(--hairline)] pt-3">
                  <a
                    href={fallbackWhatsApp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 text-[var(--cyan)] underline underline-offset-4"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Send this request directly on WhatsApp instead
                  </a>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Honeypot hidden from users & assistive tech */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="booking-website">Website</label>
              <input
                id="booking-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <AnimatePresence mode="wait">
              {/* FRAME 1: SERVICE AND OCCASION */}
              {draft.step === 1 && (
                <motion.div
                  key="frame-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="space-y-8"
                >
                  <div>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)] sm:text-3xl">
                      What are we creating?
                    </h2>
                    <p className="mt-1 text-sm text-[var(--grey)]">
                      Pick a discipline and service to see matching packages.
                    </p>
                  </div>

                  {/* Visual Discipline Cards */}
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--white)]/90">
                      Discipline <span className="text-[var(--cyan)]">*</span>
                    </span>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {(
                        [
                          { k: "photography", label: "Photography", sub: "Weddings, events & portraits" },
                          { k: "videography", label: "Videography", sub: "Films, reels & documentaries" },
                          { k: "design", label: "Graphic design", sub: "Identities, flyers & print" },
                        ] as const
                      ).map((item) => {
                        const selected = draft.kind === item.k;
                        return (
                          <button
                            key={item.k}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              const firstSvc = services.find((s) => s.kind === item.k);
                              setDraft((prev) => ({
                                ...prev,
                                kind: item.k,
                                serviceId: firstSvc?.id ?? "",
                                packageId: "",
                                occasionId: "",
                                occasionOther: "",
                              }));
                              setStepErrors({});
                            }}
                            className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-[border-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                              selected
                                ? "border-[var(--cyan)] bg-[var(--ink-2)]"
                                : "border-[var(--hairline)] bg-[var(--ink-2)]/50 hover:border-[var(--control-border)]"
                            }`}
                          >
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0908]">
                              <img
                                src={disciplineCovers[item.k]}
                                alt=""
                                aria-hidden="true"
                                className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-[1.04]"
                              />
                              {selected && (
                                <span
                                  aria-hidden="true"
                                  className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--cyan)] text-[var(--btn-action-text)]"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                            <div className="p-3.5">
                              <p className="font-serif-display text-lg font-medium text-[var(--white)]">
                                {item.label}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--grey)]">{item.sub}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField
                      id="booking-service"
                      label="Specific service"
                      required
                      error={stepErrors.serviceId}
                    >
                      {filteredServices.length === 0 ? (
                        <p className="rounded-lg border border-[var(--hairline)] bg-[var(--ink-2)] p-3 text-sm text-[var(--grey)]">
                          No active services listed under this category yet.
                        </p>
                      ) : (
                        <select
                          id="booking-service"
                          aria-invalid={Boolean(stepErrors.serviceId) || undefined}
                          aria-describedby={stepErrors.serviceId ? "booking-service-error" : undefined}
                          className={SELECT_CLASSES}
                          value={draft.serviceId}
                          onChange={(e) => {
                            const newId = e.target.value;
                            setDraft((prev) => ({ ...prev, serviceId: newId, packageId: "" }));
                          }}
                        >
                          {filteredServices.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                              {s.starting_price_minor !== null
                                ? ` (from ${formatGhsFromMinor(s.starting_price_minor)})`
                                : ""}
                            </option>
                          ))}
                        </select>
                      )}
                    </FormField>

                    <FormField
                      id="booking-occasion"
                      label="Occasion"
                      required={draft.kind !== "design"}
                      error={stepErrors.occasionId}
                      helpText={
                        draft.kind === "design"
                          ? "Optional for design briefs."
                          : "Helps us plan crew size."
                      }
                    >
                      <select
                        id="booking-occasion"
                        aria-invalid={Boolean(stepErrors.occasionId) || undefined}
                        aria-describedby={
                          stepErrors.occasionId ? "booking-occasion-error" : "booking-occasion-help"
                        }
                        className={SELECT_CLASSES}
                        value={draft.occasionId}
                        onChange={(e) => updateDraft("occasionId", e.target.value)}
                      >
                        <option value="">Select an occasion</option>
                        {filteredOccasions.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                        <option value="other">Other occasion</option>
                      </select>
                    </FormField>
                  </div>

                  {draft.occasionId === "other" && (
                    <FormField
                      id="booking-occasion-other"
                      label="Describe the occasion"
                      required
                      error={stepErrors.occasionOther}
                    >
                      <input
                        id="booking-occasion-other"
                        type="text"
                        maxLength={80}
                        aria-invalid={Boolean(stepErrors.occasionOther) || undefined}
                        aria-describedby={
                          stepErrors.occasionOther ? "booking-occasion-other-error" : undefined
                        }
                        className={INPUT_CLASSES}
                        placeholder="e.g. Book launch or thanksgiving"
                        value={draft.occasionOther}
                        onBlur={() => validateFieldOnBlur("occasionOther")}
                        onChange={(e) => updateDraft("occasionOther", e.target.value)}
                      />
                    </FormField>
                  )}

                  {/* Interactive Package Selector */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--white)]/90">
                        Starting package
                      </span>
                      <span className="text-xs text-[var(--grey)]">Optional</span>
                    </div>
                    <div className="mt-3 space-y-2" role="radiogroup" aria-label="Starting package">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={draft.packageId === ""}
                        onClick={() => updateDraft("packageId", "")}
                        className={`flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                          draft.packageId === ""
                            ? "border-[var(--cyan)] bg-[var(--ink-2)]"
                            : "border-[var(--hairline)] bg-transparent hover:border-[var(--control-border)]"
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium text-[var(--white)]">
                            Custom quote
                          </p>
                          <p className="text-xs text-[var(--grey)]">
                            Not sure yet — tailor a quote to my brief
                          </p>
                        </div>
                        <span className="font-mono-meta text-xs text-[var(--cyan)]">Custom</span>
                      </button>

                      {filteredPackages.map((p) => {
                        const checked = draft.packageId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            onClick={() => updateDraft("packageId", p.id)}
                            className={`flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                              checked
                                ? "border-[var(--cyan)] bg-[var(--ink-2)]"
                                : "border-[var(--hairline)] bg-transparent hover:border-[var(--control-border)]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--white)]">{p.name}</p>
                              {p.duration_hours && (
                                <p className="text-xs text-[var(--grey)]">
                                  {p.duration_hours} hours coverage
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 font-mono-meta text-sm font-medium tabular-nums text-[var(--cyan)]">
                              {formatGhsFromMinor(p.price_minor, p.currency)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-[var(--hairline)] pt-6">
                    <Button type="button" variant="primary" onClick={() => handleNext(1)}>
                      <span>
                        Continue to {draft.kind === "design" ? "deadline" : "when and where"}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* FRAME 2: WHEN AND WHERE / DEADLINE */}
              {draft.step === 2 && (
                <motion.div
                  key="frame-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="space-y-8"
                >
                  <div>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)] sm:text-3xl">
                      {draft.kind === "design"
                        ? "When do you need final files?"
                        : "Pick your date and location"}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--grey)]">
                      {draft.kind === "design"
                        ? "Pick your target delivery date and the file formats you need."
                        : "Booked studio dates are greyed out automatically."}
                    </p>
                  </div>

                  {draft.kind === "design" ? (
                    <>
                      <FormField
                        id="booking-deadline"
                        label="Target deadline"
                        required
                        error={stepErrors.deadline}
                      >
                        <DatePicker
                          id="booking-deadline-picker"
                          value={draft.deadline}
                          onChange={(iso) => updateDraft("deadline", iso)}
                          unavailableDates={[]}
                          earliestDate={earliestDate}
                          latestDate={latestDate}
                          todayIso={todayIso}
                          minLeadDays={settings.min_lead_days}
                          whatsappE164={settings.whatsapp_e164}
                          label="Design deadline (GMT)"
                        />
                      </FormField>

                      <div>
                        <span className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--white)]/90">
                          Deliverable formats needed
                        </span>
                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          {DESIGN_FORMATS.map((fmt) => {
                            const checked = draft.deliverableFormats.includes(fmt);
                            return (
                              <label
                                key={fmt}
                                className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                                  checked
                                    ? "border-[var(--cyan)] bg-[var(--ink-2)] text-[var(--white)]"
                                    : "border-[var(--hairline)] bg-transparent text-[var(--grey)] hover:border-[var(--control-border)] hover:text-[var(--white)]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      updateDraft("deliverableFormats", [
                                        ...draft.deliverableFormats,
                                        fmt,
                                      ]);
                                    } else {
                                      updateDraft(
                                        "deliverableFormats",
                                        draft.deliverableFormats.filter((x) => x !== fmt)
                                      );
                                    }
                                  }}
                                  className="h-4 w-4 accent-[var(--cyan)]"
                                />
                                <span>{fmt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <FormField
                        id="booking-event-date"
                        label="Event date"
                        required
                        error={stepErrors.eventDate}
                      >
                        <DatePicker
                          id="booking-event-date-picker"
                          value={draft.eventDate}
                          onChange={(iso) => updateDraft("eventDate", iso)}
                          unavailableDates={unavailableDates}
                          earliestDate={earliestDate}
                          latestDate={latestDate}
                          todayIso={todayIso}
                          minLeadDays={settings.min_lead_days}
                          whatsappE164={settings.whatsapp_e164}
                          loading={availLoading}
                          availabilityError={availError}
                          label="Crew availability (Africa/Accra)"
                        />
                      </FormField>

                      {/* Tactile Part-of-Day Pill Selector */}
                      <div>
                        <span className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--white)]/90">
                          Part of the day <span className="text-[var(--cyan)]">*</span>
                        </span>
                        <p className="mt-1 text-xs text-[var(--grey)]">
                          We confirm exact start and end hours on your quote.
                        </p>
                        <div
                          role="radiogroup"
                          aria-label="Part of the day"
                          className="mt-3 flex flex-wrap gap-2"
                        >
                          {timeOfDayValues.map((tod) => {
                            const selected = draft.timeOfDay === tod;
                            return (
                              <button
                                key={tod}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => updateDraft("timeOfDay", tod)}
                                className={`min-h-[44px] cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                                  selected
                                    ? "border-[var(--cyan)] bg-[var(--cyan)] text-[var(--btn-action-text)]"
                                    : "border-[var(--hairline)] bg-transparent text-[var(--white)] hover:border-[var(--control-border)]"
                                }`}
                              >
                                {timeOfDayLabels[tod]}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          id="booking-city"
                          label="Town or city"
                          required
                          error={stepErrors.venueCity}
                        >
                          <input
                            id="booking-city"
                            type="text"
                            maxLength={80}
                            aria-invalid={Boolean(stepErrors.venueCity) || undefined}
                            aria-describedby={stepErrors.venueCity ? "booking-city-error" : undefined}
                            className={INPUT_CLASSES}
                            placeholder="e.g. Accra, Kumasi, Takoradi"
                            value={draft.venueCity}
                            onBlur={() => validateFieldOnBlur("venueCity")}
                            onChange={(e) => updateDraft("venueCity", e.target.value)}
                          />
                        </FormField>

                        <FormField
                          id="booking-guest-count"
                          label="Estimated guests"
                          error={stepErrors.guestCount}
                        >
                          <input
                            id="booking-guest-count"
                            type="number"
                            min={1}
                            max={20000}
                            aria-invalid={Boolean(stepErrors.guestCount) || undefined}
                            aria-describedby={
                              stepErrors.guestCount ? "booking-guest-count-error" : undefined
                            }
                            className={INPUT_CLASSES}
                            placeholder="e.g. 150"
                            value={draft.guestCount}
                            onBlur={() => validateFieldOnBlur("guestCount")}
                            onChange={(e) => updateDraft("guestCount", e.target.value)}
                          />
                        </FormField>
                      </div>

                      <FormField
                        id="booking-venue"
                        label="Venue or neighbourhood"
                        error={stepErrors.venueText}
                      >
                        <input
                          id="booking-venue"
                          type="text"
                          maxLength={200}
                          aria-invalid={Boolean(stepErrors.venueText) || undefined}
                          aria-describedby={stepErrors.venueText ? "booking-venue-error" : undefined}
                          className={INPUT_CLASSES}
                          placeholder="e.g. Ridge Church or private home in East Legon"
                          value={draft.venueText}
                          onChange={(e) => updateDraft("venueText", e.target.value)}
                        />
                      </FormField>
                    </>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-6">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateDraft("step", 1)}
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Back</span>
                    </Button>
                    <Button type="button" variant="primary" onClick={() => handleNext(2)}>
                      <span>Continue to details</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* FRAME 3: DETAILS */}
              {draft.step === 3 && (
                <motion.div
                  key="frame-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="space-y-8"
                >
                  <div>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)] sm:text-3xl">
                      Share the brief
                    </h2>
                    <p className="mt-1 text-sm text-[var(--grey)]">
                      Key moments, mood references, and any special coverage notes.
                    </p>
                  </div>

                  <FormField
                    id="booking-brief"
                    label="Tell us about the job"
                    required
                    error={stepErrors.brief}
                    helpText={`${draft.brief.length} / 4000 characters (minimum 10).`}
                  >
                    <textarea
                      id="booking-brief"
                      rows={5}
                      maxLength={4000}
                      aria-invalid={Boolean(stepErrors.brief) || undefined}
                      aria-describedby={stepErrors.brief ? "booking-brief-error" : "booking-brief-help"}
                      className={TEXTAREA_CLASSES}
                      placeholder="Share the flow of the day, key moments you care about, or what your design piece needs to say."
                      value={draft.brief}
                      onBlur={() => validateFieldOnBlur("brief")}
                      onChange={(e) => updateDraft("brief", e.target.value)}
                    />
                  </FormField>

                  <div className="space-y-2">
                    <FormField
                      id="booking-reference-input"
                      label="Reference links"
                      error={linkError ?? stepErrors.referenceLinks}
                      helpText="Paste up to five links (Instagram, Pinterest, Google Drive, YouTube) showing a look you like."
                    >
                      <div className="flex gap-2">
                        <input
                          id="booking-reference-input"
                          type="url"
                          aria-invalid={Boolean(linkError ?? stepErrors.referenceLinks) || undefined}
                          aria-describedby={
                            linkError || stepErrors.referenceLinks
                              ? "booking-reference-input-error"
                              : "booking-reference-input-help"
                          }
                          className={INPUT_CLASSES}
                          placeholder="https://..."
                          value={newLinkInput}
                          onChange={(e) => setNewLinkInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                              e.preventDefault();
                              handleAddReferenceLink();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={handleAddReferenceLink}
                          className="shrink-0"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>Add</span>
                        </Button>
                      </div>
                    </FormField>

                    {draft.referenceLinks.length > 0 && (
                      <ul className="space-y-2 pt-1">
                        {draft.referenceLinks.map((url, idx) => (
                          <li
                            key={`${url}-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--ink-2)] px-3 py-1.5 text-xs"
                          >
                            <span className="truncate font-mono-meta text-[var(--cyan)]">{url}</span>
                            <button
                              type="button"
                              aria-label={`Remove link ${idx + 1}`}
                              onClick={() =>
                                updateDraft(
                                  "referenceLinks",
                                  draft.referenceLinks.filter((_, i) => i !== idx)
                                )
                              }
                              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[var(--grey)] hover:text-[var(--red)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {settings.budget_bands.length > 0 && (
                    <FormField
                      id="booking-budget"
                      label="Approximate budget"
                      helpText="Helps us tailor package options; leave blank if unsure."
                    >
                      <select
                        id="booking-budget"
                        className={SELECT_CLASSES}
                        value={draft.budgetBand}
                        onChange={(e) => updateDraft("budgetBand", e.target.value)}
                      >
                        <option value="">Prefer not to say / Not sure yet</option>
                        {settings.budget_bands.map((band) => (
                          <option key={band} value={band}>
                            {band}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-6">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateDraft("step", 2)}
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Back</span>
                    </Button>
                    <Button type="button" variant="primary" onClick={() => handleNext(3)}>
                      <span>Continue to contact</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* FRAME 4: CONTACT AND CONSENT */}
              {draft.step === 4 && (
                <motion.div
                  key="frame-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="space-y-8"
                >
                  <div>
                    <h2 className="font-serif-display text-2xl font-medium text-[var(--white)] sm:text-3xl">
                      Where should we send your quote?
                    </h2>
                    <p className="mt-1 text-sm text-[var(--grey)]">
                      You will receive a private status link and itemised quote within one working day.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField
                      id="booking-client-name"
                      label="Full name"
                      required
                      error={stepErrors.clientName}
                    >
                      <input
                        id="booking-client-name"
                        type="text"
                        autoComplete="name"
                        maxLength={120}
                        aria-invalid={Boolean(stepErrors.clientName) || undefined}
                        aria-describedby={
                          stepErrors.clientName ? "booking-client-name-error" : undefined
                        }
                        className={INPUT_CLASSES}
                        placeholder="e.g. Kwame Boateng"
                        value={draft.clientName}
                        onBlur={() => validateFieldOnBlur("clientName")}
                        onChange={(e) => updateDraft("clientName", e.target.value)}
                      />
                    </FormField>

                    <FormField
                      id="booking-client-phone"
                      label="WhatsApp / phone number"
                      required
                      error={stepErrors.clientPhone}
                      helpText="Ghana numbers accepted with or without +233."
                    >
                      <input
                        id="booking-client-phone"
                        type="tel"
                        autoComplete="tel"
                        aria-invalid={Boolean(stepErrors.clientPhone) || undefined}
                        aria-describedby={
                          stepErrors.clientPhone
                            ? "booking-client-phone-error"
                            : "booking-client-phone-help"
                        }
                        className={INPUT_CLASSES}
                        placeholder="e.g. 024 000 0000"
                        value={draft.clientPhone}
                        onBlur={() => validateFieldOnBlur("clientPhone")}
                        onChange={(e) => updateDraft("clientPhone", e.target.value)}
                      />
                    </FormField>
                  </div>

                  <FormField
                    id="booking-client-email"
                    label="Email address"
                    required
                    error={stepErrors.clientEmail}
                    helpText="Your reference and private status link are sent here."
                  >
                    <input
                      id="booking-client-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(stepErrors.clientEmail) || undefined}
                      aria-describedby={
                        stepErrors.clientEmail
                          ? "booking-client-email-error"
                          : "booking-client-email-help"
                      }
                      className={INPUT_CLASSES}
                      placeholder="ama@gmail.com"
                      value={draft.clientEmail}
                      onBlur={() => validateFieldOnBlur("clientEmail")}
                      onChange={(e) => updateDraft("clientEmail", e.target.value)}
                    />
                  </FormField>

                  {/* Tactile Preferred Contact Selector */}
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--white)]/90">
                      Preferred way to reach you <span className="text-[var(--cyan)]">*</span>
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Preferred way to reach you"
                      className="mt-3 grid grid-cols-3 gap-2.5"
                    >
                      {contactMethodValues.map((m) => {
                        const selected = draft.preferredContact === m;
                        const label =
                          m === "whatsapp" ? "WhatsApp" : m === "phone" ? "Phone call" : "Email";
                        return (
                          <button
                            key={m}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => updateDraft("preferredContact", m)}
                            className={`min-h-[46px] cursor-pointer rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
                              selected
                                ? "border-[var(--cyan)] bg-[var(--cyan)] text-[var(--btn-action-text)]"
                                : "border-[var(--hairline)] bg-transparent text-[var(--white)] hover:border-[var(--control-border)]"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[var(--hairline)] pt-5">
                    <label className="flex cursor-pointer items-start gap-3 text-sm text-[var(--white)]">
                      <input
                        id="booking-consent"
                        type="checkbox"
                        checked={draft.consentAccepted}
                        aria-invalid={Boolean(stepErrors.consentAccepted) || undefined}
                        aria-describedby={
                          stepErrors.consentAccepted ? "booking-consent-error" : undefined
                        }
                        onChange={(e) => updateDraft("consentAccepted", e.target.checked)}
                        className="mt-1 h-5 w-5 shrink-0 accent-[var(--cyan)]"
                      />
                      <span>
                        I have read and accept the{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          className="text-[var(--cyan)] underline underline-offset-4"
                        >
                          Privacy Policy (v{policyVersions.privacyVersion})
                        </Link>{" "}
                        and{" "}
                        <Link
                          href="/booking-policy"
                          target="_blank"
                          className="text-[var(--cyan)] underline underline-offset-4"
                        >
                          Booking Policy (v{policyVersions.bookingPolicyVersion})
                        </Link>
                        .
                      </span>
                    </label>
                    {stepErrors.consentAccepted && (
                      <p
                        id="booking-consent-error"
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-medium text-[var(--red)]"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{stepErrors.consentAccepted}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-6">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateDraft("step", 3)}
                      disabled={submitting}
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Back</span>
                    </Button>
                    <Button type="submit" variant="primary" disabled={submitting}>
                      {submitting ? "Sending request..." : "Send booking request"}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>

        {/* RIGHT COLUMN: Sticky Studio Concierge & Live Brief Dossier */}
        <aside className="lg:sticky lg:top-28 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)]">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0908]">
              <img
                src={dossierPreviewImage}
                alt={`${settings.business_name} ${draft.kind}`}
                className={`h-full w-full ${
                  draft.kind === "photography" ? "object-cover object-[50%_20%]" : "object-contain p-5"
                }`}
              />
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-baseline justify-between gap-2 border-b border-[var(--hairline)] pb-4">
                <h3 className="font-serif-display text-xl font-medium text-[var(--white)]">
                  Your booking brief
                </h3>
                <span className="font-mono-meta text-[11px] uppercase tracking-[0.14em] text-[var(--cyan)]">
                  Step 0{draft.step} / 04
                </span>
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[var(--grey)]">Discipline</dt>
                  <dd className="font-medium capitalize text-[var(--white)]">{draft.kind}</dd>
                </div>

                {selectedService && (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--grey)]">Service</dt>
                    <dd className="text-right font-medium text-[var(--white)]">
                      {selectedService.name}
                    </dd>
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-[var(--grey)]">Package</dt>
                  <dd className="text-right font-medium tabular-nums text-[var(--white)]">
                    {selectedPackage
                      ? `${selectedPackage.name} · ${formatGhsFromMinor(selectedPackage.price_minor, selectedPackage.currency)}`
                      : "Custom quote"}
                  </dd>
                </div>

                {(selectedOccasion || draft.occasionOther.trim()) && (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--grey)]">Occasion</dt>
                    <dd className="text-right text-[var(--white)]">
                      {draft.occasionId === "other"
                        ? draft.occasionOther.trim()
                        : selectedOccasion?.name}
                    </dd>
                  </div>
                )}

                {(draft.kind === "design" ? draft.deadline : draft.eventDate) && (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="flex items-center gap-1.5 text-[var(--grey)]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{draft.kind === "design" ? "Deadline" : "Date"}</span>
                    </dt>
                    <dd className="font-mono-meta text-xs text-[var(--white)]">
                      {draft.kind === "design"
                        ? draft.deadline
                        : `${draft.eventDate} · ${timeOfDayLabels[draft.timeOfDay]}`}
                    </dd>
                  </div>
                )}

                {draft.kind !== "design" && draft.venueCity.trim() && (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="flex items-center gap-1.5 text-[var(--grey)]">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Location</span>
                    </dt>
                    <dd className="text-right text-[var(--white)]">
                      {draft.venueText.trim()
                        ? `${draft.venueText.trim()}, ${draft.venueCity.trim()}`
                        : draft.venueCity.trim()}
                    </dd>
                  </div>
                )}

                {draft.budgetBand && (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[var(--grey)]">Budget</dt>
                    <dd className="text-right text-[var(--white)]">{draft.budgetBand}</dd>
                  </div>
                )}
              </dl>

              <div className="border-t border-[var(--hairline)] pt-5 text-xs text-[var(--grey)]">
                <p>No payment required today. Quotes arrive within one working day.</p>
                <a
                  href={fallbackWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--black)] px-4 text-xs font-medium text-[var(--white)] transition-colors hover:border-[var(--cyan)] hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Prefer to talk first? Message on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
