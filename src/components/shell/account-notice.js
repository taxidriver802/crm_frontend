"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/auth/auth-frame";
import { Alert } from "@/components/ui/alert";
import { Icon } from "@/components/icons";
import { FormActions } from "@/components/ui/field";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { api } from "@/lib/api";
import { Field } from "@/components/ui/field";
import { formatDate, formatDateTime } from "@/lib/helper";
import { downloadUrl, exportStatusLabel, useCompanyExports } from "@/lib/company-exports";

/**
 * What the company's account state means for its staff (PLAN_operator.md §3),
 * shown by the shell:
 * - past due: a warning banner, everything still works;
 * - suspended: a banner saying the workspace is read-only;
 * - no access (waiting for approval, not approved, closed, on hold): a full
 *   page in place of the workspace, with only sign-out.
 */
export function AccountBanner() {
  const { account } = useWorkspace();
  const status = account?.status;
  if (status !== "past_due" && status !== "suspended") return null;

  const when = account.next_status_at ? formatDate(account.next_status_at) : null;
  const message =
    status === "past_due"
      ? `This company’s payment is past due. Everything keeps working${when ? ` until ${when}` : ""}; after that the workspace becomes read-only.`
      : `This company’s account is suspended. The workspace is read-only${when ? ` until ${when}` : ""}: you can view and download, but not change anything.`;

  return (
    <div className="shrink-0 border-b border-base px-4 py-2 sm:px-6">
      <Alert tone="warning">{message}</Alert>
    </div>
  );
}

const LOCKOUT_TITLE = {
  company_pending: "Waiting for approval",
  company_denied: "Not approved",
  company_pending_deletion: "Workspace closed",
  company_on_hold: "Workspace on hold",
};

/** In place of the workspace while the company allows no access. */
export function AccountGate({ children }) {
  const { lockout, company } = useWorkspace();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  if (!lockout) return children;

  async function signOut() {
    setSigningOut(true);
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* the cookie may already be gone; go to sign in either way */
    } finally {
      router.replace("/login");
    }
  }

  // Primary unless the closing page has its own main action.
  function signOutButton(primary) {
    return (
      <button
        type="button"
        className={primary ? "btn btn-primary w-full" : "btn w-full"}
        onClick={signOut}
        disabled={signingOut}
      >
        {signingOut ? "Signing out…" : "Sign out"}
      </button>
    );
  }

  return (
    <AuthFrame
      title={LOCKOUT_TITLE[lockout.code] || "Workspace unavailable"}
      description={lockout.message}
      company={company}
    >
      {lockout.code === "company_pending_deletion" && lockout.role === "owner" ? (
        <FinalExport signOutButton={signOutButton} />
      ) : (
        <div className="space-y-4">
          {lockout.code === "company_pending_deletion" ? (
            <p className="text-center text-sm text-muted">
              Need a copy of the company’s data? Ask its owner to request a final export.
            </p>
          ) : null}
          <FormActions>{signOutButton(true)}</FormActions>
        </div>
      )}
    </AuthFrame>
  );
}

/**
 * While the company is closing, its owner asks for one last copy of its
 * data. The operator approves it; it is then ready here for 72 hours.
 */
function FinalExport({ signOutButton }) {
  const { exports, error, setError, reload } = useCompanyExports();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const latest = (exports ?? []).find((exp) => exp.kind === "final");
  const open = latest && ["requested", "approved", "building"].includes(latest.status);

  async function request(e) {
    e.preventDefault();
    if (!password) return;
    setSubmitting(true);
    setError("");
    try {
      await api("/company-export/final", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setPassword("");
      await reload();
    } catch (err) {
      setError(err?.message || "Could not request the export.");
    } finally {
      setSubmitting(false);
    }
  }

  // Every state: its content, then the buttons, one 16px rhythm, nothing after.
  if (exports === null) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-full" />
        <FormActions>{signOutButton(true)}</FormActions>
      </div>
    );
  }

  if (latest?.can_download) {
    return (
      <div className="space-y-4">
        <p className="text-center text-sm text-muted">
          Your final export is ready until {formatDateTime(latest.expires_at)}.
        </p>
        <FormActions>
          <a href={downloadUrl(latest)} className="btn btn-primary w-full" download>
            <Icon name="download" className="h-3.5 w-3.5" />
            Download export
          </a>
        </FormActions>
        <FormActions>{signOutButton(false)}</FormActions>
      </div>
    );
  }

  if (open) {
    return (
      <div className="space-y-4">
        <p className="text-center text-sm text-muted">
          Final export: {exportStatusLabel(latest.status).toLowerCase()}. It will be ready
          here once it is approved and prepared.
        </p>
        <FormActions>{signOutButton(true)}</FormActions>
      </div>
    );
  }

  return (
    <form onSubmit={request} className="space-y-4">
      {latest?.status === "denied" ? (
        <Alert tone="warning">
          Your last request wasn’t approved. You can ask again.
        </Alert>
      ) : null}
      <Field
        label="Your password"
        required
        help="A copy of every record and file, for 72 hours after it is approved."
      >
        <input
          type="password"
          className="input"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </Field>
      {error ? <Alert variant="inline">{error}</Alert> : null}
      <FormActions>
        <button
          type="submit"
          className="btn btn-primary w-full"
          disabled={submitting || !password}
        >
          {submitting ? "Requesting…" : "Request final export"}
        </button>
      </FormActions>
      <FormActions>{signOutButton(false)}</FormActions>
    </form>
  );
}
