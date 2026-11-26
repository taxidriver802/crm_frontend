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
        body: JSON.stringify({ email, password }),
      });
      router.replace("/operator");
    } catch (err) {
      setError(err?.status === 429 ? err.message : "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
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
