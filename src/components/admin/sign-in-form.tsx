"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LUXURY_EASE } from "@/components/motion/luxury-motion";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { FormField, INPUT_CLASSES } from "@/components/ui/form-field";
import { adminSignInSchema, adminVerifyTotpSchema } from "@/modules/admin/schema";

export function AdminSignInForm({
  showLocalHint,
  returnTo = "/admin",
}: {
  showLocalHint: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "totp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [adminDisplay, setAdminDisplay] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    code?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clientParsed = adminSignInSchema.safeParse({ email: email.trim(), password });
    if (!clientParsed.success) {
      const errs = clientParsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: errs.email?.[0],
        password: errs.password?.[0],
      });
      setError(errs.email?.[0] ?? errs.password?.[0] ?? "Enter a valid email and password.");
      return;
    }

    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/admin/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientParsed.data),
      });
      const body = (await res.json().catch(() => ({}))) as {
        nextStep?: "done" | "verify_totp";
        detail?: string;
        displayName?: string;
        fieldErrors?: Record<string, string[]>;
      };
      if (!res.ok) {
        if (body.fieldErrors) {
          setFieldErrors({
            email: body.fieldErrors.email?.[0],
            password: body.fieldErrors.password?.[0],
          });
        }
        setError(body.detail ?? "Sign in failed.");
        return;
      }
      if (body.nextStep === "done") {
        router.push(returnTo.startsWith("/admin") ? returnTo : "/admin");
        router.refresh();
        return;
      }
      setAdminDisplay(body.displayName ?? email);
      setStep("totp");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleTotpSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clientParsed = adminVerifyTotpSchema.safeParse({ code: totpCode.trim() });
    if (!clientParsed.success) {
      const codeErr =
        clientParsed.error.flatten().fieldErrors.code?.[0] ??
        "Enter the 6-digit authenticator code.";
      setFieldErrors({ code: codeErr });
      setError(codeErr);
      return;
    }

    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/admin/auth/verify-totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientParsed.data),
      });
      const body = (await res.json().catch(() => ({}))) as {
        detail?: string;
        fieldErrors?: Record<string, string[]>;
      };
      if (!res.ok) {
        if (body.fieldErrors?.code?.[0]) {
          setFieldErrors({ code: body.fieldErrors.code[0] });
        }
        setError(body.detail ?? "Authenticator code rejected.");
        return;
      }
      router.push(returnTo.startsWith("/admin") ? returnTo : "/admin");
      router.refresh();
    } catch {
      setError("Network error while verifying code.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--black)] text-[var(--white)] lg:grid lg:grid-cols-12">
      {/* Editorial Studio Panel (visible on large screens) */}
      <aside className="relative hidden overflow-hidden border-r border-[var(--hairline)] bg-[#0B0A09] p-12 text-[#F7F4EE] lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: "url('/media/hephzibah-hero-bg.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0A09]/80 via-[#0B0A09]/55 to-[#0B0A09]/95"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <Link href="/" aria-label="Hephzibah Media">
            <BrandLogo variant="dark" size="md" priority />
          </Link>
        </div>

        <div className="relative z-10 space-y-5">
          <p className="font-mono-meta text-[11px] uppercase tracking-[0.24em] text-[#D4AF6A]">
            Private Studio Desk
          </p>
          <h2 className="font-serif-display text-4xl font-medium leading-[1.06] tracking-[-0.02em] text-[#F7F4EE] xl:text-5xl">
            Manage commissions, quotes, and galleries with quiet precision.
          </h2>
          <div className="h-[1px] w-16 bg-[#D4AF6A]/70" aria-hidden="true" />
          <p className="max-w-sm text-sm leading-relaxed text-[#A8A298]">
            Protected by individual team accounts and time-based two-factor verification.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 font-mono-meta text-[11px] uppercase tracking-[0.18em] text-[#A8A298]">
          <span>Accra &middot; Ghana</span>
          <span>MFA Enforced</span>
        </div>
      </aside>

      {/* Sign-In Form Column */}
      <main className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:col-span-7 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: LUXURY_EASE }}
          className="w-full max-w-md space-y-7"
        >
          <div className="flex items-center justify-between lg:hidden">
            <Link href="/" aria-label="Hephzibah Media">
              <BrandLogo variant="auto" size="sm" priority />
            </Link>
            <span className="font-mono-meta text-[10px] uppercase tracking-[0.2em] text-[var(--cyan)]">
              Studio Desk
            </span>
          </div>

          <div className="rounded-3xl border border-[var(--hairline)] bg-[var(--ink-2)] p-7 shadow-[var(--card-shadow)] sm:p-9">
            <header className="space-y-2 border-b border-[var(--hairline)] pb-6">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-meta text-[11px] uppercase tracking-[0.2em] text-[var(--cyan)]">
                  {step === "password" ? "Step 01 · Credentials" : "Step 02 · Authenticator"}
                </p>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--black)] text-[var(--cyan)]">
                  {step === "password" ? (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </div>
              <h1 className="font-serif-display text-3xl font-medium tracking-[-0.02em] text-[var(--white)] sm:text-4xl">
                {step === "password" ? "Welcome back" : "Verify identity"}
              </h1>
              <p className="text-sm leading-relaxed text-[var(--grey)]">
                {step === "password"
                  ? "Sign in with your studio email and password."
                  : `Signed in as ${adminDisplay}. Enter the 6-digit code from your authenticator app.`}
              </p>
            </header>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--red)]/70 bg-[var(--black)] p-3.5 text-sm text-[var(--red)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="text-[var(--white)]">{error}</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              {step === "password" ? (
                <motion.form
                  key="password-step"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  onSubmit={handlePasswordSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  <FormField id="admin-email" label="Email" required error={fieldErrors.email}>
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "admin-email-error" : undefined}
                      className={INPUT_CLASSES}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                      }}
                      placeholder="name@hephzibahmedia.com"
                    />
                  </FormField>

                  <FormField id="admin-password" label="Password" required error={fieldErrors.password}>
                    <div className="relative">
                      <input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? "admin-password-error" : undefined}
                        className={`${INPUT_CLASSES} pr-12`}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--grey)] transition-colors hover:text-[var(--cyan)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </FormField>

                  <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                    {loading
                      ? "Checking credentials..."
                      : showLocalHint
                        ? "Sign in to desk"
                        : "Continue to authenticator"}
                  </Button>
                </motion.form>
              ) : (
                <motion.form
                  key="totp-step"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  onSubmit={handleTotpSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  <FormField
                    id="admin-totp"
                    label="6-digit authenticator code"
                    required
                    error={fieldErrors.code}
                    helpText="Open your TOTP authenticator app and enter the current 6-digit code."
                  >
                    <input
                      id="admin-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      aria-invalid={Boolean(fieldErrors.code)}
                      aria-describedby={fieldErrors.code ? "admin-totp-error" : "admin-totp-help"}
                      className={`${INPUT_CLASSES} text-center font-mono-meta text-xl tracking-[0.35em]`}
                      value={totpCode}
                      onChange={(e) => {
                        setTotpCode(e.target.value.replace(/\D/g, ""));
                        if (fieldErrors.code) setFieldErrors((p) => ({ ...p, code: undefined }));
                      }}
                      placeholder="000000"
                    />
                  </FormField>

                  <div className="flex flex-col gap-2.5">
                    <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{loading ? "Verifying..." : "Verify & enter desk"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setStep("password");
                        setTotpCode("");
                        setError(null);
                      }}
                    >
                      Use a different account
                    </Button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {showLocalHint && (
              <p className="mt-6 border-t border-[var(--hairline)] pt-4 text-xs text-[var(--muted-text)]">
                Localhost mode: OTP verification is skipped locally and enforced in production.
              </p>
            )}
          </div>

          <div className="text-center">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 font-mono-meta text-xs uppercase tracking-[0.16em] text-[var(--grey)] transition-colors hover:text-[var(--cyan)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to public website</span>
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
