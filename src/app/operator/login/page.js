"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Field, FormActions } from "@/components/ui/field";
import { EmailInput } from "@/components/ui/formatted-inputs";
import { AuthFrame } from "@/components/auth/auth-frame";
import { emailError } from "@/lib/input-format";
import { operatorApi } from "@/lib/operator";

export default function OperatorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [emailFieldError, setEmailFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Two-step sign-in: after the right password, the authenticator's code.
  const [needsCode, setNeedsCode] = useState(false);
  const [code, setCode] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const nextEmailError = emailError(email, { required: true });
    if (nextEmailError) {
      setEmailFieldError(nextEmailError);
      return;
    }
    setEmailFieldError("");
    setError("");

    try {
      setSubmitting(true);
      await operatorApi("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, code: needsCode ? code : undefined }),
      });
      router.replace("/operator");
    } catch (err) {
      const errorCode = err?.data?.code;
      if (errorCode === "totp_required") {
        setNeedsCode(true);
        return;
      }
      setError(
        err?.status === 429 ||
          errorCode === "totp_invalid" ||
          errorCode === "totp_unreadable"
          ? err.message
          : "Invalid credentials",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (needsCode) {
    return (
      <AuthFrame
        title="Operator sign-in"
        description="Enter the code from your authenticator app."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            label="Code"
            htmlFor="operator-code"
            required
            help="The 6-digit code for Joist operator."
          >
            <input
              id="operator-code"
              type="text"
              className="input"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,7}"
              maxLength={7}
              autoFocus
            />
          </Field>

          {error ? <Alert variant="inline">{error}</Alert> : null}

          <FormActions>
            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={submitting}
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </FormActions>

          <p className="text-center text-sm text-muted">
            <button
              type="button"
              className="font-medium text-accent"
              onClick={() => {
                setNeedsCode(false);
                setCode("");
                setError("");
              }}
            >
              Use another account
            </button>
          </p>
        </form>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Operator sign-in" description="Every company on this host.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" htmlFor="operator-email" required error={emailFieldError}>
          <EmailInput
            id="operator-email"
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

        <Field label="Password" htmlFor="operator-password" required>
          <input
            id="operator-password"
            type="password"
            placeholder="Enter your password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </Field>

        {error ? <Alert variant="inline">{error}</Alert> : null}

        <FormActions>
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </FormActions>
      </form>
    </AuthFrame>
  );
}
