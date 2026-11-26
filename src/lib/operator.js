import { api, ApiError } from "@/lib/api";

/**
 * The operator's pages (crm_backend PLAN_operator.md). They talk to
 * /api/operator only, never to a company's routes.
 */

export const COMPANY_STATUS_LABEL = {
  pending: "Pending",
  denied: "Denied",
  trial: "Trial",
  active: "Active",
  past_due: "Past due",
  suspended: "Suspended",
  pending_deletion: "Pending deletion",
  on_hold: "On hold",
};

export const COMPANY_STATUS_ORDER = [
  "pending",
  "trial",
  "active",
  "past_due",
  "suspended",
  "pending_deletion",
  "on_hold",
  "denied",
];

export function companyStatusLabel(status) {
  return COMPANY_STATUS_LABEL[status] || status || "—";
}

/** Calls the operator API. A 401 means "not signed in"; callers send you to sign in. */
export function operatorApi(path, options) {
  return api(`/operator${path}`, options);
}

export function isSignedOut(error) {
  return error instanceof ApiError && error.status === 401;
}

export function personName(owner) {
  return owner?.name || owner?.email || "—";
}
