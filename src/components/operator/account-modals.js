"use client";

import { useId, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ModalFrame } from "@/components/ui/overlay";
import { Field, FormActions } from "@/components/ui/field";
import { EmailInput } from "@/components/ui/formatted-inputs";
import { emailError } from "@/lib/input-format";
import { companyStatusLabel, operatorApi } from "@/lib/operator";

/** Moves that take access away need a reason (the backend refuses without one). */
const NEEDS_REASON = new Set(["denied", "suspended", "pending_deletion", "past_due"]);

/**
 * One change to a company's account, sent to /operator/companies/:id/<path>.
 *
 * `action` describes it:
 *   { path (or endpoint, a full /operator path), title, description, submitLabel, tone, reason: "required" | "optional",
 *     choices?: [{ value, label }]  (sent as `to`),
 *     days?: true                   (sent as `days`),
 *     notify?: { label, help }      (a checkbox, sent as `notify`),
 *     body?: {}                     (sent as is: confirm_unverified once the warning is shown),
 *     confirmSlug?: slug            (typed in again, sent as `confirm_slug`),
 *     warning? }
 * The modal is written the way the invite modal is: ModalFrame, a heading
 * with a description, Field controls, an inline Alert, FormActions.
 */
export function AccountActionModal({ companyId, action, onClose, onDone }) {
  if (!action) return null;
  // Mounted fresh for each action, so nothing carries over from the last one.
  return (
    <ActionForm
      key={action.key}
      companyId={companyId}
      action={action}
      onClose={onClose}
      onDone={onDone}
    />
  );
}

function ActionForm({ companyId, action, onClose, onDone }) {
  const titleId = useId();
  const [to, setTo] = useState(action.choices?.[0]?.value ?? "");
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(false);
  const [typedSlug, setTypedSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const reasonRequired =
    action.reason === "required" || (action.choices && NEEDS_REASON.has(to));

  async function handleSubmit(e) {
    e.preventDefault();
    if (reasonRequired && !reason.trim()) {
      setError("Give a reason for this change.");
      return;
    }
    if (action.confirmSlug && typedSlug.trim().toLowerCase() !== action.confirmSlug) {
      setError("Type the company’s slug to confirm.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const body = { ...action.body, reason: reason.trim() || undefined };
      if (action.choices) body.to = to;
      if (action.notify) body.notify = notify;
      if (action.confirmSlug) body.confirm_slug = typedSlug.trim().toLowerCase();
      if (action.days) body.days = Number(days);
      // Most changes are the company's; an export request has its own address.
      const endpoint =
        action.endpoint || `/companies/${encodeURIComponent(companyId)}/${action.path}`;
      const data = await operatorApi(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });
      onDone(data.company);
    } catch (err) {
      setError(err?.message || "Failed to change this account.");
      setSubmitting(false);
    }
  }

  return (
    <ModalFrame open onClose={submitting ? undefined : onClose} labelledBy={titleId}>
      <div className="border-b border-base p-4">
        <h2 id={titleId} className="section-heading">
          {action.title}
        </h2>
        {action.description ? (
          <p className="mt-1 text-sm text-muted">{action.description}</p>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        {action.warning ? <Alert tone="warning">{action.warning}</Alert> : null}

        {action.choices ? (
          <Field label="Move to" required>
            <select value={to} onChange={(e) => setTo(e.target.value)} className="input">
              {action.choices.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {action.days ? (
          <Field label="Days" required help="Added to the date the timer is due.">
            <input
              type="number"
              min={1}
              max={365}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="input"
              required
            />
          </Field>
        ) : null}

        <Field
          label="Reason"
          required={reasonRequired}
          help="Kept in the account history. The company doesn’t see it."
        >
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="input min-h-[96px] resize-y"
            maxLength={500}
          />
        </Field>

        {action.confirmSlug ? (
          <Field
            label="Type the slug to confirm"
            required
            help={`The company’s slug is ${action.confirmSlug}.`}
          >
            <input
              value={typedSlug}
              onChange={(e) => setTypedSlug(e.target.value)}
              className="input"
              required
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
        ) : null}

        {action.notify ? (
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={notify}
              onChange={(e) => setNotify(e.target.checked)}
            />
            <span>
              <span className="font-medium">{action.notify.label}</span>
              <span className="block text-xs text-muted">{action.notify.help}</span>
            </span>
          </label>
        ) : null}

        {error ? <Alert variant="inline">{error}</Alert> : null}

        <FormActions className="justify-end pt-2">
          <button type="button" onClick={onClose} className="btn" disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={action.tone === "danger" ? "btn btn-danger" : "btn btn-primary"}
          >
            {submitting ? "Working…" : action.submitLabel}
          </button>
        </FormActions>
      </form>
    </ModalFrame>
  );
}

function unverifiedWarning(owner) {
  return `The owner (${owner.email}) hasn’t confirmed their email address yet. Approving sends the welcome email there anyway.`;
}

/** The actions a company's state offers, for the detail page's header. */
export function accountActions(company) {
  const owner = company.owner;
  const unverified = owner && !owner.email_verified;
  const moves = company.moves || [];
  const actions = { primary: [], more: [] };

  if (company.status === "pending") {
    actions.primary.push({
      key: "approve",
      label: "Approve",
      primary: true,
      path: "approve",
      title: "Approve this company",
      description: "It starts a 30-day trial and its staff can sign in.",
      submitLabel: "Approve",
      reason: "optional",
      warning: unverified ? unverifiedWarning(owner) : null,
      // The warning above is the confirmation the server asks for.
      body: unverified ? { confirm_unverified: true } : undefined,
    });
    actions.primary.push({
      key: "deny",
      label: "Deny",
      path: "deny",
      title: "Deny this company",
      description:
        "Its staff can’t sign in. It’s cleared after 45 days unless you approve it.",
      submitLabel: "Deny",
      tone: "danger",
      reason: "required",
      notify: {
        label: "Email the owner",
        help: "Tells them the company wasn’t approved. The reason isn’t included.",
      },
    });
    return actions;
  }

  if (company.status === "denied") {
    actions.primary.push({
      key: "remove",
      label: "Remove now",
      path: "remove",
      title: "Remove this company now",
      description:
        "For a test sign-up or spam. Its records and people are removed for good, without an email, and its slug is free again. A tombstone keeps its name and dates.",
      submitLabel: "Remove company",
      tone: "danger",
      reason: "optional",
      confirmSlug: company.slug,
    });
  }

  if (company.status === "pending_deletion") {
    if (company.ready_to_delete) {
      actions.primary.push({
        key: "delete",
        label: "Delete",
        path: "delete",
        title: "Delete this company",
        description:
          "Its records, files and people are removed for good. A tombstone keeps its name, dates and history, and its slug is held for 180 days.",
        submitLabel: "Delete company",
        tone: "danger",
        reason: "optional",
        confirmSlug: company.slug,
      });
    }
    actions.primary.push({
      key: "restore",
      label: "Restore",
      primary: true,
      path: "restore",
      title: "Restore this company",
      description: "The deletion countdown is cancelled.",
      submitLabel: "Restore",
      reason: "optional",
      choices: [
        { value: "suspended", label: "Suspended, with 14 days to pay" },
        { value: "active", label: "Active (already paid, or closed by mistake)" },
      ],
    });
  } else if (company.status === "on_hold") {
    actions.primary.push({
      key: "release",
      label: "Lift hold",
      primary: true,
      path: "release",
      title: "Lift the hold",
      description: `Back to ${companyStatusLabel(company.held_from_status) || "its earlier state"}, with the time it had left.`,
      submitLabel: "Lift hold",
      reason: "optional",
    });
  }

  const statusMoves = company.status === "pending_deletion" ? [] : moves;
  if (statusMoves.length) {
    actions.primary.push({
      key: "status",
      label: "Change status",
      path: "status",
      title: "Change status",
      description: `Now ${companyStatusLabel(company.status)}.`,
      submitLabel: "Change status",
      reason: "optional",
      choices: statusMoves.map((value) => ({ value, label: companyStatusLabel(value) })),
      // Approving a denied company later: the same check as Approve.
      ...(company.status === "denied" && unverified
        ? {
            // A denied company can only move to trial, so this is always an approval.
            warning: unverifiedWarning(owner),
            body: { confirm_unverified: true },
          }
        : {}),
    });
  }

  if (company.next_status_at) {
    actions.more.push({
      key: "extend",
      label: "Extend timer",
      path: "extend",
      title: "Extend the timer",
      description:
        company.status === "denied"
          ? "Denied is due to be cleared. Push that date out."
          : `${companyStatusLabel(company.status)} is due to move on. Push that date out.`,
      submitLabel: "Extend",
      reason: "optional",
      days: true,
    });
  }
  if (company.can_hold) {
    actions.more.push({
      key: "hold",
      label: "Put on hold",
      path: "hold",
      title: "Put this company on hold",
      description:
        "Nobody can sign in and client links stop working. Its timer stops until you lift the hold.",
      submitLabel: "Put on hold",
      tone: "danger",
      reason: "required",
    });
  }
  return actions;
}

/** The account's own fields. A slug change is repeated to confirm. */
export function EditAccountModal({ company, open, onClose, onDone }) {
  if (!open || !company) return null;
  return <EditForm company={company} onClose={onClose} onDone={onDone} />;
}

function EditForm({ company, onClose, onDone }) {
  const titleId = useId();
  const [form, setForm] = useState(() => ({
    name: company.name || "",
    slug: company.slug || "",
    plan: company.plan || "",
    billing_email: company.billing_email || "",
    operator_notes: company.operator_notes || "",
  }));
  const [confirmSlug, setConfirmSlug] = useState("");
  const [emailFieldError, setEmailFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const slugChanged = form.slug.trim().toLowerCase() !== company.slug;
  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const nextEmailError = emailError(form.billing_email);
    if (nextEmailError) {
      setEmailFieldError(nextEmailError);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const body = { ...form, slug: form.slug.trim().toLowerCase() };
      if (slugChanged) body.confirm_slug = confirmSlug.trim().toLowerCase();
      const data = await operatorApi(`/companies/${encodeURIComponent(company.id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      onDone(data.company);
    } catch (err) {
      setError(err?.message || "Failed to save this account.");
      setSubmitting(false);
    }
  }

  return (
    <ModalFrame open onClose={submitting ? undefined : onClose} labelledBy={titleId}>
      <div className="border-b border-base p-4">
        <h2 id={titleId} className="section-heading">
          Edit account
        </h2>
        <p className="mt-1 text-sm text-muted">
          The company’s name, slug, plan and billing contact, and your notes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <Field label="Name" required>
          <input
            value={form.name}
            onChange={set("name")}
            className="input"
            required
            maxLength={200}
          />
        </Field>

        <Field label="Slug" required help="What its staff type to sign in.">
          <input
            value={form.slug}
            onChange={set("slug")}
            className="input"
            required
            maxLength={100}
          />
        </Field>

        {slugChanged ? (
          <Field
            label="Repeat the new slug"
            required
            help="Changing the slug changes how this company signs in."
          >
            <input
              value={confirmSlug}
              onChange={(e) => setConfirmSlug(e.target.value)}
              className="input"
              required
            />
          </Field>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Plan">
            <input
              value={form.plan}
              onChange={set("plan")}
              className="input"
              maxLength={60}
            />
          </Field>
          <Field label="Billing email" error={emailFieldError}>
            <EmailInput
              value={form.billing_email}
              invalid={Boolean(emailFieldError)}
              onChange={(value) => {
                setForm((prev) => ({ ...prev, billing_email: value }));
                if (emailFieldError) setEmailFieldError("");
              }}
              onBlur={() => setEmailFieldError(emailError(form.billing_email))}
            />
          </Field>
        </div>

        <Field label="Notes" help="Yours only. The company never sees them.">
          <textarea
            value={form.operator_notes}
            onChange={set("operator_notes")}
            className="input min-h-[120px] resize-y"
          />
        </Field>

        {error ? <Alert variant="inline">{error}</Alert> : null}

        <FormActions className="justify-end pt-2">
          <button type="button" onClick={onClose} className="btn" disabled={submitting}>
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? "Saving…" : "Save"}
          </button>
        </FormActions>
      </form>
    </ModalFrame>
  );
}

/** Approve or deny a closing company's final export. */
export function exportActions(exp) {
  if (exp.kind !== "final" || exp.status !== "requested") return [];
  const endpoint = (verb) => `/exports/${encodeURIComponent(exp.id)}/${verb}`;
  return [
    {
      key: `approve-export-${exp.id}`,
      label: "Approve",
      primary: true,
      endpoint: endpoint("approve"),
      title: "Approve the final export",
      description:
        "The system builds it and only the owner can download it, for 72 hours. You never see what is in it.",
      submitLabel: "Approve",
      reason: "optional",
    },
    {
      key: `deny-export-${exp.id}`,
      label: "Deny",
      endpoint: endpoint("deny"),
      title: "Deny the final export",
      description: "The owner can ask again.",
      submitLabel: "Deny",
      tone: "danger",
      reason: "required",
    },
  ];
}
