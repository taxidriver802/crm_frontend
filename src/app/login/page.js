"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Alert } from "@/components/ui/alert";
import { Field, FormActions } from "@/components/ui/field";
import { EmailInput } from "@/components/ui/formatted-inputs";
import { emailError } from "@/lib/input-format";
import { AuthFrame } from "@/components/auth/auth-frame";
import { useThemeController } from "@/components/theme/theme-controller";
import { usePwaInstall } from "@/lib/pwa";
import {
  COMPANY_SLUG_RE,
  clearStoredCompanySlug,
  normalizeCompanySlug,
  readStoredCompanySlug,
  writeStoredCompanySlug,
} from "@/lib/company-slug";

export default function LoginPage() {
  const router = useRouter();
  const { setCompanyPaletteId } = useThemeController();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [slug, setSlug] = useState("");
  const [resolvedCompany, setResolvedCompany] = useState(null);
  // The slug whose lookup has finished, found or not.
  const [checkedSlug, setCheckedSlug] = useState(null);
  // Null until the browser has read the remembered slug ("" when none).
  const [rememberedSlug, setRememberedSlug] = useState(null);
  const slugEdited = useRef(false);
  const [unknownSlug, setUnknownSlug] = useState("");
  const [error, setError] = useState("");
  const [emailFieldError, setEmailFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // A new owner who hasn't confirmed their email: { email, slug } to send
  // the link to again, and whether it was sent.
  const [unverified, setUnverified] = useState(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    // The welcome email's link names the company: ?company=<slug>.
    const fromLink = normalizeCompanySlug(
      new URLSearchParams(window.location.search).get("company") || "",
    );
    const remembered = COMPANY_SLUG_RE.test(fromLink) ? fromLink : readStoredCompanySlug();
    setRememberedSlug(normalizeCompanySlug(remembered));
    setSlug(remembered);
  }, []);

  const normalizedSlug = useMemo(() => normalizeCompanySlug(slug), [slug]);
  const slugIsUnknown =
    Boolean(normalizedSlug) && unknownSlug === normalizedSlug;
  // Only the company the slug names right now. A company found for an
  // earlier slug never stays on screen while the next one is looked up.
  const company =
    resolvedCompany && resolvedCompany.slug === normalizedSlug ? resolvedCompany : null;
  // Before the remembered slug is read, and while it is looked up, hold a
  // quiet tile instead of flashing Joist and then the company.
  const brandPending =
    rememberedSlug === null ||
    (Boolean(rememberedSlug) &&
      normalizedSlug === rememberedSlug &&
      checkedSlug !== normalizedSlug &&
      COMPANY_SLUG_RE.test(normalizedSlug));
  const canSubmit =
    !submitting && COMPANY_SLUG_RE.test(normalizedSlug) && !slugIsUnknown;

  useEffect(() => {
    if (!normalizedSlug || !COMPANY_SLUG_RE.test(normalizedSlug)) {
      setResolvedCompany(null);
      // Clearing the slug by hand also lets go of that company's palette.
      if (slugEdited.current) setCompanyPaletteId(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/public/companies/${encodeURIComponent(normalizedSlug)}`,
          { signal: controller.signal, credentials: "omit" }
        );
        if (controller.signal.aborted) return;
        if (res.status === 404) {
          setResolvedCompany(null);
          setCheckedSlug(normalizedSlug);
          setUnknownSlug(normalizedSlug);
          setCompanyPaletteId(null);
          if (readStoredCompanySlug() === normalizedSlug) {
            clearStoredCompanySlug();
          }
          return;
        }
        if (!res.ok) {
          setResolvedCompany(null);
          setCheckedSlug(normalizedSlug);
          return;
        }
        const data = await res.json();
        if (controller.signal.aborted) return;
        setResolvedCompany(data.company || null);
        setCheckedSlug(normalizedSlug);
        setUnknownSlug((current) =>
          current === normalizedSlug ? "" : current
        );
        if (data.company?.palette_id) {
          setCompanyPaletteId(data.company.palette_id);
        }
      } catch (err) {
        if (err?.name === "AbortError") return;
        setResolvedCompany(null);
        setCheckedSlug(normalizedSlug);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [normalizedSlug, setCompanyPaletteId]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    const nextEmailError = emailError(email, { required: true });
    if (nextEmailError) {
      setEmailFieldError(nextEmailError);
      return;
    }
    setEmailFieldError("");
    setError("");
    setUnverified(null);

    try {
      setSubmitting(true);

      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          company_slug: normalizedSlug,
        }),
      });

      writeStoredCompanySlug(data.company?.slug || normalizedSlug);
      if (data.company?.palette_id) setCompanyPaletteId(data.company.palette_id);
      router.replace("/dashboard");
    } catch (err) {
      // The right password for a company that can't be used now: the server
      // says why (email not confirmed, waiting for approval, closed, on hold).
      const code = String(err?.data?.code || "");
      setError(
        err?.status === 403 && (code.startsWith("company_") || code === "email_unverified")
          ? err.message
          : "Invalid credentials",
      );
      if (err?.status === 403 && code === "email_unverified") {
        setUnverified({ email, slug: normalizedSlug, sent: false });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function resendLink() {
    if (!unverified) return;
    setResending(true);
    try {
      const res = await fetch("/api/auth/verify-email/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ email: unverified.email, company_slug: unverified.slug }),
      });
      if (res.status === 429) {
        setError("Too many requests for this account. Wait an hour, then try again.");
        return;
      }
      if (!res.ok) {
        setError("Check the company slug and email, then try again.");
        return;
      }
      setError("");
      setUnverified((prev) => (prev ? { ...prev, sent: true } : prev));
    } catch {
      setError("Couldn’t reach Joist. Check your connection and try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthFrame
      title="Sign in"
      company={company}
      pending={brandPending}
      description={
        company?.name
          ? `Sign in to ${company.name}.`
          : "Access your CRM workspace."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Company slug"
          htmlFor="login-slug"
          required
          error={slugIsUnknown ? "Unknown company" : undefined}
          help={
            slugIsUnknown
              ? undefined
              : company?.name ||
                "Letters, numbers, and hyphens. This picks which company to sign into."
          }
        >
          <input
            id="login-slug"
            type="text"
            placeholder="northside-roofing"
            className="input"
            value={slug}
            onChange={(e) => {
              slugEdited.current = true;
              setSlug(e.target.value);
            }}
            required
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
          />
        </Field>

        <Field label="Email" htmlFor="login-email" required error={emailFieldError}>
          <EmailInput
            id="login-email"
            placeholder="you@example.com"
            value={email}
            invalid={Boolean(emailFieldError)}
            onChange={(value) => {
              setEmail(value);
              if (emailFieldError) setEmailFieldError("");
            }}
            onBlur={() => setEmailFieldError(emailError(email, { required: true }))}
            required
          />
        </Field>

        <Field label="Password" htmlFor="login-password" required>
          <input
            id="login-password"
            type="password"
            placeholder="Enter your password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </Field>
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="font-medium text-accent">
            Forgot password?
          </Link>
        </p>

        {error ? <Alert variant="inline">{error}</Alert> : null}
        {unverified?.sent ? (
          <Alert tone="success">
            We’ve emailed a new link to {unverified.email}. It lasts 24 hours.
          </Alert>
        ) : null}

        <FormActions>
          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={!canSubmit}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </FormActions>
        {unverified && !unverified.sent ? (
          <button type="button" className="btn w-full" onClick={resendLink} disabled={resending}>
            {resending ? "Sending…" : "Send the link again"}
          </button>
        ) : null}
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Starting a new workspace?{" "}
        <Link href="/register" className="font-medium text-accent">
          Create a company
        </Link>
      </p>
      <IosInstallHint />
    </AuthFrame>
  );
}

function IosInstallHint() {
  const { showIosHint, dismiss } = usePwaInstall();
  if (!showIosHint) return null;

  return (
    <div className="mt-4">
      <Alert tone="info">
        <p>Install Joist from Safari: tap Share, then Add to Home Screen.</p>
        <button type="button" className="btn mt-2 px-3 py-1.5 text-xs" onClick={dismiss}>
          Dismiss
        </button>
      </Alert>
    </div>
  );
}
