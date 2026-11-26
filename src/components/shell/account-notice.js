"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/auth/auth-frame";
import { Alert } from "@/components/ui/alert";
import { FormActions } from "@/components/ui/field";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/helper";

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

  return (
    <AuthFrame
      title={LOCKOUT_TITLE[lockout.code] || "Workspace unavailable"}
      description={lockout.message}
      company={company}
    >
      <FormActions>
        <button type="button" className="btn btn-primary w-full" onClick={signOut} disabled={signingOut}>
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </FormActions>
    </AuthFrame>
  );
}
