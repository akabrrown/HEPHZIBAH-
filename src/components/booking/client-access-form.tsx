"use client";

import { CheckCircle2, Mail, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormField, INPUT_CLASSES } from "@/components/ui/form-field";

export function ClientAccessForm({ whatsappUrl }: { whatsappUrl: string }) {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ reference?: string; email?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSentMessage(null);

    const refClean = reference.trim().toUpperCase();
    const emailClean = email.trim().toLowerCase();
    const nextErrors: { reference?: string; email?: string } = {};

    if (!/^HM-[0-9]{4}-[A-Z2-9]{5}$/.test(refClean)) {
      nextErrors.reference = "Enter a valid booking reference (for example HM-2612-ABCDE).";
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailClean)) {
      nextErrors.email = "Enter the email address you used when booking.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings/recover-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: refClean, email: emailClean }),
      });
      const body = (await res.json().catch(() => null)) as {
        message?: string;
        detail?: string;
        fieldErrors?: Record<string, string[]>;
      } | null;

      if (!res.ok) {
        if (body?.fieldErrors) {
          setFieldErrors({
            reference: body.fieldErrors.reference?.[0],
            email: body.fieldErrors.email?.[0],
          });
        }
        setFormError(body?.detail ?? "Could not send access link right now. Please try again.");
        return;
      }

      setSentMessage(
        body?.message ??
          "If that booking reference and email match our records, a fresh private status and gallery link has been sent to your inbox."
      );
      setReference("");
      setEmail("");
    } catch {
      setFormError("Network error while sending your link. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {sentMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-3 rounded-2xl border border-[var(--cyan)]/60 bg-[var(--ink-2)] p-5 text-sm text-[var(--white)]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cyan)]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">Check your inbox</p>
            <p className="text-[var(--grey)] leading-relaxed">{sentMessage}</p>
          </div>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--red)] bg-[var(--ink-2)] p-4 text-sm text-[var(--red)]"
        >
          {formError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-3xl border border-[var(--hairline)] bg-[var(--ink-2)] p-6 sm:p-8"
      >
        <FormField
          id="client-access-ref"
          label="Booking reference"
          required
          helpText="Found in your booking confirmation email (format: HM-2612-ABCDE)."
          error={fieldErrors.reference}
        >
          <input
            id="client-access-ref"
            type="text"
            autoComplete="off"
            spellCheck={false}
            className={`${INPUT_CLASSES} font-mono-meta uppercase`}
            placeholder="HM-2612-ABCDE"
            value={reference}
            onChange={(e) => {
              setReference(e.target.value);
              if (fieldErrors.reference) {
                setFieldErrors((prev) => ({ ...prev, reference: undefined }));
              }
            }}
          />
        </FormField>

        <FormField
          id="client-access-email"
          label="Booking email address"
          required
          helpText="Must match the email address you submitted with your booking."
          error={fieldErrors.email}
        >
          <input
            id="client-access-email"
            type="email"
            autoComplete="email"
            className={INPUT_CLASSES}
            placeholder="ama@gmail.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <Button type="submit" variant="primary" disabled={submitting}>
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Sending access link..." : "Email me a fresh access link"}</span>
          </Button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-[var(--grey)] transition-colors hover:text-[var(--cyan)]"
          >
            <MessageCircle className="h-4 w-4 text-[var(--cyan)]" aria-hidden="true" />
            <span>Lost your reference? Message us on WhatsApp</span>
          </a>
        </div>
      </form>
    </div>
  );
}
