"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OperatorFrame } from "@/components/operator/operator-frame";
import { SectionCard } from "@/components/ui/section-card";
import { MetaItem, MetaList } from "@/components/ui/meta";
import { Alert } from "@/components/ui/alert";
import { Field, FormActions } from "@/components/ui/field";
import { SectionSkeleton } from "@/components/loading/loadingSkeletons";
import { formatDate, formatDateTime } from "@/lib/helper";
import { isSignedOut, operatorApi } from "@/lib/operator";

/** The key in groups of four, as authenticator apps show it. */
function groupKey(secret) {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}

/**
 * The operator's own sign-in (PLAN_operator.md §5): who is signed in, and
 * two-step sign-in with an authenticator app.
 */
export default function OperatorAccountPage() {
  const router = useRouter();
  const [operator, setOperator] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const data = await operatorApi("/auth/me");
      setError("");
      setOperator(data.operator);
    } catch (err) {
      if (isSignedOut(err)) return router.replace("/operator/login");
      setError("Failed to load your account.");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <OperatorFrame
      title="Account"
      description={operator?.email || (error ? null : "Loading…")}
    >
      {error ? <Alert variant="inline">{error}</Alert> : null}

      <SectionCard title="Sign-in">
        {!operator ? (
          error ? null : (
            <SectionSkeleton rows={2} />
          )
        ) : (
          <MetaList>
            <MetaItem label="Email">{operator.email}</MetaItem>
            <MetaItem label="Last sign-in">
              {formatDateTime(operator.last_login_at)}
            </MetaItem>
          </MetaList>
        )}
      </SectionCard>

      {operator ? <TwoStep operator={operator} onChange={load} /> : null}
    </OperatorFrame>
  );
}

function TwoStep({ operator, onChange }) {
  // null, "setup" ({ secret, uri }) or "off" (turning it off).
  const [mode, setMode] = useState(null);
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  function reset() {
    setMode(null);
    setSetup(null);
    setCode("");
    setPassword("");
    setError("");
  }

  async function start() {
    setWorking(true);
    setError("");
    try {
      const data = await operatorApi("/auth/totp/setup", { method: "POST" });
      setSetup({ secret: data.secret, uri: data.uri });
      setMode("setup");
    } catch (err) {
      setError(err?.message || "Failed to start the setup.");
    } finally {
      setWorking(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setWorking(true);
    setError("");
    try {
      if (mode === "setup") {
        await operatorApi("/auth/totp/enable", {
          method: "POST",
          body: JSON.stringify({ code }),
        });
      } else {
        await operatorApi("/auth/totp/disable", {
          method: "POST",
          body: JSON.stringify({ password, code }),
        });
      }
      reset();
      await onChange();
    } catch (err) {
      setError(err?.message || "Failed to change two-step sign-in.");
    } finally {
      setWorking(false);
    }
  }

  const on = Boolean(operator.totp_enabled);

  return (
    <SectionCard
      title="Two-step sign-in"
      description="A code from an authenticator app at every sign-in, as well as your password."
      right={
        mode ? null : on ? (
          <button type="button" className="btn btn-sm" onClick={() => setMode("off")}>
            Turn off
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={start}
            disabled={working}
          >
            {working ? "Starting…" : "Turn on"}
          </button>
        )
      }
    >
      {mode === "setup" && setup ? (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm">
            Add this key to your authenticator app, then enter the code it shows. On a
            phone, you can{" "}
            <a href={setup.uri} className="font-medium text-accent">
              open it in the app
            </a>{" "}
            instead.
          </p>
          <Field label="Key" help="Joist operator, time-based, 6 digits.">
            <input
              className="input font-mono text-xs"
              readOnly
              value={groupKey(setup.secret)}
              onFocus={(e) => e.target.select()}
            />
          </Field>
          <CodeField value={code} onChange={setCode} />
          {error ? <Alert variant="inline">{error}</Alert> : null}
          <FormActions className="justify-end">
            <button
              type="button"
              className="btn btn-sm"
              onClick={reset}
              disabled={working}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={working}>
              {working ? "Checking…" : "Turn on"}
            </button>
          </FormActions>
        </form>
      ) : mode === "off" ? (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Password" htmlFor="totp-password" required>
            <input
              id="totp-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </Field>
          <CodeField value={code} onChange={setCode} />
          {error ? <Alert variant="inline">{error}</Alert> : null}
          <FormActions className="justify-end">
            <button
              type="button"
              className="btn btn-sm"
              onClick={reset}
              disabled={working}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-danger btn-sm" disabled={working}>
              {working ? "Turning off…" : "Turn off"}
            </button>
          </FormActions>
        </form>
      ) : (
        <div className="space-y-2">
          <p className="text-sm">
            {on
              ? `On since ${formatDate(operator.totp_enabled_at)}. Signing in asks for a code.`
              : "Off. Signing in needs only your password."}
          </p>
          <p className="text-xs text-muted">
            Lost the app? On the host, run operator:create with --reset --clear-totp to
            turn it off.
          </p>
          {error ? <Alert variant="inline">{error}</Alert> : null}
        </div>
      )}
    </SectionCard>
  );
}

function CodeField({ value, onChange }) {
  return (
    <Field
      label="Code"
      htmlFor="totp-code"
      required
      help="The 6-digit code for Joist operator."
    >
      <input
        id="totp-code"
        type="text"
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
      />
    </Field>
  );
}
