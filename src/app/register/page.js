"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { writeStoredCompanySlug } from "@/lib/company-slug";
import { MarkPicker, DEFAULT_COMPANY_MARK_ID } from "@/components/brand/company-mark";
import { useThemeController } from "@/components/theme/theme-controller";
import { Alert } from "@/components/ui/alert";
import { Field, FormActions } from "@/components/ui/field";
import { EmailInput } from "@/components/ui/formatted-inputs";
import { emailError } from "@/lib/input-format";
import { AuthFrame } from "@/components/auth/auth-frame";

export default function RegisterPage() {
  const router = useRouter();
  const { setCompanyPaletteId } = useThemeController();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [slug, setSlug] = useState("");
  const [markId, setMarkId] = useState(DEFAULT_COMPANY_MARK_ID);
  const [showMark, setShowMark] = useState(false);
  const [error, setError] = useState("");
  const [emailFieldError, setEmailFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  // { mode, mail } from the server: which sign-up this Joist takes.
  const [registration, setRegistration] = useState(null);
  // Once signed up: { email, slug, name, mail, emailSent }. The owner
  // confirms their email next; nobody is signed in yet.
  const [sent, setSent] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api("/auth/registration")
      .then((data) => {
        if (!cancelled) setRegistration({ mode: data.mode, mail: Boolean(data.mail) });
      })
      .catch(() => {
        // The form still works; the server refuses what it doesn't take.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const nextEmailError = emailError(email, { required: true });
    if (nextEmailError) {
      setEmailFieldError(nextEmailError);
      return;
    }
    setEmailFieldError("");
    setError("");

    try {
      setSubmitting(true);

      const data = await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          password,
          company_name: companyName,
          slug: slug.trim() || undefined,
          mark_id: markId !== DEFAULT_COMPANY_MARK_ID ? markId : undefined,
          invite_code: inviteCode.trim() || undefined,
        }),
      });

      writeStoredCompanySlug(data.company?.slug);
      if (data.company?.palette_id) setCompanyPaletteId(data.company.palette_id);
      if (data.next === "verify_email") {
        setSent({
          email: data.email,
          slug: data.company?.slug,
          name: data.company?.name,
          company: data.company || null,
          mail: Boolean(data.mail),
          emailSent: Boolean(data.email_sent),
        });
        return;
      }
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the company.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) return <CheckEmail sent={sent} />;

  if (registration?.mode === "closed") {
    return (
      <AuthFrame
        title="Create a company"
        description="Set up your workspace. You will be the owner."
      >
        <div className="space-y-4" data-testid="register-closed">
          <Alert tone="info">Joist isn’t taking new sign-ups right now.</Alert>
          <Link href="/login" className="btn w-full">
            Back to sign in
          </Link>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title="Create a company"
      description="Set up your workspace. You will be the owner."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Company name" htmlFor="register-company" required>
          <input
            id="register-company"
            type="text"
            placeholder="Northside Roofing"
            className="input"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            required
            autoComplete="organization"
          />
        </Field>

        <Field
          label="Company slug"
          htmlFor="register-slug"
          help="Letters, numbers, and hyphens. Leave blank to generate from the company name."
        >
          <input
            id="register-slug"
            type="text"
            placeholder="northside-roofing"
            className="input"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            autoComplete="off"
          />
        </Field>

        <div>
          <button
            type="button"
            className="text-sm font-medium text-accent"
            onClick={() => setShowMark((open) => !open)}
            aria-expanded={showMark}
          >
            {showMark ? "Hide company mark" : "Choose a company mark"}
          </button>
          {showMark ? (
            <div className="mt-3">
              <MarkPicker value={markId} onChange={setMarkId} name={companyName} />
              <p className="field-help mt-2">
                Optional. You can change this later in Settings → Company look.
              </p>
            </div>
          ) : null}
        </div>

        <Field label="First name" htmlFor="register-first" required>
          <input
            id="register-first"
            type="text"
            className="input"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            autoComplete="given-name"
          />
        </Field>

        <Field label="Last name" htmlFor="register-last" required>
          <input
            id="register-last"
            type="text"
            className="input"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            autoComplete="family-name"
          />
        </Field>

        <Field label="Email" htmlFor="register-email" required error={emailFieldError}>
          <EmailInput
            id="register-email"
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

        <Field label="Password" htmlFor="register-password" required>
          <input
            id="register-password"
            type="password"
            placeholder="At least 8 characters"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>

        {registration?.mode === "invite_code" ? (
          <Field
            label="Sign-up code"
            htmlFor="register-code"
            help="If you were given one. Without it, we review the company first."
          >
            <input
              id="register-code"
              type="text"
              className="input"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
        ) : null}

        {error ? <Alert variant="inline">{error}</Alert> : null}

        <FormActions>
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? "Creating…" : "Create company"}
          </button>
        </FormActions>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-accent">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  );
}

/**
 * After sign-up: the owner confirms their email, then the company waits for
 * review. Nobody is signed in. "Send the link again" answers the same
 * whatever the account, as Forgot does.
 */
function CheckEmail({ sent }) {
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState("");

  async function resend() {
    setError("");
    setResending(true);
    try {
      const res = await fetch("/api/auth/verify-email/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ email: sent.email, company_slug: sent.slug }),
      });
      if (res.status === 429) {
        setError("Too many requests for this account. Wait an hour, then try again.");
        return;
      }
      if (!res.ok) {
        setError("Check the company slug and email, then try again.");
        return;
      }
      setResent(true);
    } catch {
      setError("Couldn’t reach Joist. Check your connection and try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthFrame
      title="Check your email"
      company={sent.company}
      description={
        sent.name
          ? `Confirm your email to finish signing up ${sent.name}.`
          : "Confirm your email to finish signing up."
      }
    >
      <div className="space-y-4" data-testid="register-sent">
        {sent.mail ? (
          <Alert tone="success">
            We’ve emailed a link to {sent.email}. Open it to confirm your email, and we’ll
            review the company. The link lasts 24 hours.
          </Alert>
        ) : (
          <Alert tone="info">
            This Joist can’t send email yet, so the link can’t reach you. Contact whoever
            runs this Joist to finish signing up.
          </Alert>
        )}
        {resent ? (
          <Alert tone="success">
            Sent again. Use the newest link; the older one no longer works.
          </Alert>
        ) : null}
        {error ? <Alert variant="inline">{error}</Alert> : null}
        {sent.mail ? (
          <button
            type="button"
            className="btn w-full"
            onClick={resend}
            disabled={resending}
          >
            {resending ? "Sending…" : "Send the link again"}
          </button>
        ) : null}
        <p className="text-center text-sm text-muted">
          <Link href="/login" className="font-medium text-accent">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthFrame>
  );
}
