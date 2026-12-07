"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OperatorFrame } from "@/components/operator/operator-frame";
import { DetailHeader } from "@/components/ui/detail-header";
import { SectionCard } from "@/components/ui/section-card";
import { MetaItem, MetaList } from "@/components/ui/meta";
import { StatusBadge } from "@/components/ui/status-badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/error-boundary";
import { DetailSkeleton } from "@/components/loading/loadingSkeletons";
import { DetailMoreMenu, DetailMoreMenuItem } from "@/components/detail-more-menu";
import {
  AccountActionModal,
  EditAccountModal,
  accountActions,
  exportActions,
} from "@/components/operator/account-modals";
import { EXPORT_KIND_LABEL, exportStatusLabel } from "@/lib/company-exports";
import { formatBytes, formatDate, formatDateTime } from "@/lib/helper";
import { companyStatusLabel, isSignedOut, operatorApi, personName } from "@/lib/operator";

const EVENT_LABEL = {
  registered: "Signed up",
  email_verified: "Owner confirmed their email",
  approved: "Approved",
  denied: "Denied",
  status_changed: "Status changed",
  held: "Put on hold",
  released: "Hold lifted",
  edited: "Edited",
  restored: "Restored",
  export_requested: "Export requested",
  export_approved: "Export approved",
  export_denied: "Export not approved",
  export_built: "Export ready",
  export_failed: "Export failed",
  export_downloaded: "Export downloaded",
  extended: "Timer extended",
  timer_moved: "Moved on by the timer",
  reminder_sent: "Reminder emailed",
  ready_to_delete: "Ready to delete",
  deleted: "Deleted",
  cleared: "Cleared",
};

// Who did it, when no operator did: the owner, the timer or Joist itself.
const NO_OPERATOR_ACTOR = {
  registered: "the owner",
  email_verified: "the owner",
  export_requested: "the owner",
  export_downloaded: "the owner",
  timer_moved: "the lifecycle timer",
  reminder_sent: "the lifecycle timer",
  ready_to_delete: "the lifecycle timer",
  cleared: "the lifecycle timer",
};

function eventActor(event) {
  return event.operator_email || NO_OPERATOR_ACTOR[event.event] || "Joist";
}

function eventSummary(event) {
  const label = EVENT_LABEL[event.event] || event.event;
  if (event.from_status || event.to_status) {
    const from = event.from_status ? companyStatusLabel(event.from_status) : "—";
    const to = event.to_status ? companyStatusLabel(event.to_status) : "—";
    return `${label}: ${from} → ${to}`;
  }
  return label;
}

export default function OperatorCompanyPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [company, setCompany] = useState(null);
  const [error, setError] = useState("");
  const [action, setAction] = useState(null);
  const [editing, setEditing] = useState(false);

  function changed(next) {
    setAction(null);
    setEditing(false);
    // A delete answers with no company: it is gone.
    if (!next) {
      router.replace("/operator/companies");
      return;
    }
    setCompany(next);
  }

  async function load() {
    try {
      const data = await operatorApi(`/companies/${encodeURIComponent(id)}`);
      setError("");
      setCompany(data.company);
    } catch (err) {
      if (isSignedOut(err)) return router.replace("/operator/login");
      setError(
        err?.status === 404 ? "No company with this id." : "Failed to load this company.",
      );
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <OperatorFrame
      title={company?.name || "Company"}
      description={company ? company.slug : error ? null : "Loading…"}
    >
      {error ? <Alert variant="inline">{error}</Alert> : null}
      {!company && !error ? <DetailSkeleton /> : null}

      {company ? (
        <>
          <DetailHeader
            subtitle={company.slug}
            actions={
              <CompanyActions
                company={company}
                onAction={setAction}
                onEdit={() => setEditing(true)}
              />
            }
            badges={
              <>
                <StatusBadge
                  kind="company"
                  size="md"
                  status={companyStatusLabel(company.status)}
                />
                {company.plan ? (
                  <StatusBadge size="md">{company.plan}</StatusBadge>
                ) : null}
              </>
            }
          >
            {company.status_reason ? (
              <p className="text-sm text-muted">{company.status_reason}</p>
            ) : null}
            {company.ready_to_delete ? (
              <Alert tone="warning">
                Its deletion date passed on {formatDate(company.next_status_at)}. Delete
                it, or restore it.
              </Alert>
            ) : null}
          </DetailHeader>

          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="Account">
              <MetaList>
                <MetaItem label="Status">
                  {companyStatusLabel(company.status)} since{" "}
                  {formatDate(company.status_changed_at)}
                </MetaItem>
                {company.clears_at ? (
                  <MetaItem label="Clears on">
                    {formatDateTime(company.clears_at)}
                  </MetaItem>
                ) : (
                  <MetaItem label="Moves on">
                    {company.next_status_at
                      ? formatDateTime(company.next_status_at)
                      : null}
                  </MetaItem>
                )}
                <MetaItem label="Trial ends">
                  {company.trial_ends_at ? formatDate(company.trial_ends_at) : null}
                </MetaItem>
                <MetaItem label="Billing email">{company.billing_email}</MetaItem>
                <MetaItem label="Approved">
                  {company.approved_at ? formatDate(company.approved_at) : null}
                </MetaItem>
                <MetaItem label="Created">{formatDate(company.created_at)}</MetaItem>
              </MetaList>
            </SectionCard>

            <SectionCard title="Owner and seats">
              <MetaList>
                <MetaItem label="Owner">
                  {company.owner ? (
                    <>
                      {personName(company.owner)}
                      <div className="text-xs text-muted">
                        {company.owner.email} ·{" "}
                        {company.owner.email_verified
                          ? "email confirmed"
                          : "email not confirmed"}
                      </div>
                    </>
                  ) : null}
                </MetaItem>
                <MetaItem label="Seats">
                  {company.seats.active} active · {company.seats.invited} invited ·{" "}
                  {company.seats.disabled} disabled
                </MetaItem>
                <MetaItem label="Last sign-in">
                  {formatDateTime(company.last_sign_in_at)}
                </MetaItem>
                <MetaItem label="Storage">{formatBytes(company.storage_bytes)}</MetaItem>
              </MetaList>
            </SectionCard>

            <SectionCard
              title="Records"
              description="Counts only. Their contents stay with the company."
            >
              <MetaList className="grid grid-cols-2 gap-3 space-y-0 sm:grid-cols-3">
                <MetaItem label="Leads">{company.counts.leads}</MetaItem>
                <MetaItem label="Jobs">{company.counts.jobs}</MetaItem>
                <MetaItem label="Estimates">{company.counts.estimates}</MetaItem>
                <MetaItem label="Invoices">{company.counts.invoices}</MetaItem>
                <MetaItem label="Files">{company.counts.files}</MetaItem>
              </MetaList>
            </SectionCard>

            <SectionCard
              title="Notes"
              description="Yours only. The company never sees them."
            >
              {company.operator_notes ? (
                <p className="whitespace-pre-wrap text-sm">{company.operator_notes}</p>
              ) : (
                <EmptyState title="No notes yet" />
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Exports"
            description="Their records, never their contents. Only the owner can download an export."
          >
            {company.exports.length === 0 ? (
              <EmptyState title="No exports yet" />
            ) : (
              <ol className="space-y-3">
                {company.exports.map((exp) => (
                  <li
                    key={exp.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-medium">
                        {EXPORT_KIND_LABEL[exp.kind] || "Export"} ·{" "}
                        {exportStatusLabel(exp.status)}
                      </div>
                      <div className="text-xs text-muted">
                        Asked {formatDateTime(exp.created_at)}
                        {exp.byte_size != null ? ` · ${formatBytes(exp.byte_size)}` : ""}
                        {exp.download_count ? ` · downloaded ${exp.download_count}×` : ""}
                        {exp.deny_reason ? ` · ${exp.deny_reason}` : ""}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {exportActions(exp).map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          className={
                            item.primary ? "btn btn-primary btn-sm" : "btn btn-sm"
                          }
                          onClick={() => setAction(item)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>

          <SectionCard title="Account history">
            {company.events.length === 0 ? (
              <EmptyState title="Nothing has happened to this account yet" />
            ) : (
              <ol className="space-y-3">
                {company.events.map((event) => (
                  <li key={event.id} className="text-sm">
                    <div className="font-medium">{eventSummary(event)}</div>
                    <div className="text-xs text-muted">
                      {formatDateTime(event.created_at)} · {eventActor(event)}
                      {event.detail?.reason ? ` · ${event.detail.reason}` : ""}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
          <AccountActionModal
            companyId={company.id}
            action={action}
            onClose={() => setAction(null)}
            onDone={changed}
          />
          <EditAccountModal
            company={company}
            open={editing}
            onClose={() => setEditing(false)}
            onDone={changed}
          />
        </>
      ) : null}
    </OperatorFrame>
  );
}

/** The header's actions, written the way the task detail writes them. */
function CompanyActions({ company, onAction, onEdit }) {
  const { primary, more } = accountActions(company);
  return (
    <>
      <button type="button" className="btn btn-sm" onClick={onEdit}>
        Edit
      </button>
      {primary.map((item) => (
        <button
          key={item.key}
          type="button"
          className={item.primary ? "btn btn-primary btn-sm" : "btn btn-sm"}
          onClick={() => onAction(item)}
        >
          {item.label}
        </button>
      ))}
      {more.length ? (
        <DetailMoreMenu label="More">
          {more.map((item) => (
            <DetailMoreMenuItem
              key={item.key}
              type="button"
              className={item.tone === "danger" ? "text-danger" : "text-main"}
              onClick={() => onAction(item)}
            >
              {item.label}
            </DetailMoreMenuItem>
          ))}
        </DetailMoreMenu>
      ) : null}
    </>
  );
}
