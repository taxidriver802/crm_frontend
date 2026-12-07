"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OperatorFrame } from "@/components/operator/operator-frame";
import { StatCard } from "@/components/ui/stat-card";
import { SectionCard } from "@/components/ui/section-card";
import { ListRow } from "@/components/ui/list-row";
import { StatusBadge } from "@/components/ui/status-badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/error-boundary";
import { SectionSkeleton, StatCardSkeleton } from "@/components/loading/loadingSkeletons";
import { formatDate, formatDateTime } from "@/lib/helper";
import {
  COMPANY_STATUS_ORDER,
  companyStatusLabel,
  isSignedOut,
  operatorApi,
  personName,
} from "@/lib/operator";

export default function OperatorOverviewPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const next = await operatorApi("/overview");
      setError("");
      setData(next);
    } catch (err) {
      if (isSignedOut(err)) return router.replace("/operator/login");
      setError("Failed to load the overview.");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <OperatorFrame
      title="Overview"
      description={
        data
          ? `${data.companies} companies · ${data.active_people} people active`
          : "Loading…"
      }
    >
      {error ? <Alert variant="inline">{error}</Alert> : null}
      {data && !data.totp_enabled ? (
        <Alert tone="warning">
          Two-step sign-in is off. Turn it on in{" "}
          <Link href="/operator/account" className="font-medium text-accent">
            Account
          </Link>
          .
        </Alert>
      ) : null}
      {data?.lifecycle?.dry_run ? (
        <Alert tone="info">
          The lifecycle timer is in dry run. It logs what it would do and changes no
          company.
        </Alert>
      ) : null}

      <section
        aria-label="Companies by status"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {data
          ? COMPANY_STATUS_ORDER.map((status) => (
              <StatCard
                key={status}
                size="metric"
                label={companyStatusLabel(status)}
                value={data.totals[status] ?? 0}
                href={`/operator/companies?status=${status}`}
                returnTo={false}
              />
            ))
          : error
            ? null
            : Array.from({ length: 8 }).map((_, i) => <StatCardSkeleton key={i} />)}
      </section>

      <SectionCard
        title="Waiting for approval"
        description={
          data
            ? `${data.signups_7d} new ${data.signups_7d === 1 ? "company" : "companies"} in the last 7 days`
            : null
        }
      >
        {!data ? (
          error ? null : (
            <SectionSkeleton rows={2} />
          )
        ) : data.pending.length === 0 ? (
          <EmptyState title="No companies waiting" />
        ) : (
          <div className="space-y-2">
            {data.pending.map((company) => (
              <ListRow
                key={company.id}
                href={`/operator/companies/${company.id}`}
                returnTo={false}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{company.name}</div>
                  <div className="truncate text-xs text-muted">
                    {personName(company.owner)} · {company.owner?.email || "no owner"} ·
                    asked {formatDate(company.created_at)}
                    {company.clears_at
                      ? ` · clears ${formatDate(company.clears_at)}`
                      : ""}
                  </div>
                </div>
                <StatusBadge
                  kind="user"
                  status={company.owner?.email_verified ? "Active" : "Pending"}
                >
                  {company.owner?.email_verified
                    ? "Email confirmed"
                    : "Email not confirmed"}
                </StatusBadge>
              </ListRow>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Export requests"
        description="Closing companies asking for their final export."
      >
        {!data ? (
          error ? null : (
            <SectionSkeleton rows={1} />
          )
        ) : data.export_requests.length === 0 ? (
          <EmptyState title="No export requests" />
        ) : (
          <div className="space-y-2">
            {data.export_requests.map((req) => (
              <ListRow
                key={req.id}
                href={`/operator/companies/${req.company.id}`}
                returnTo={false}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{req.company.name}</div>
                  <div className="truncate text-xs text-muted">
                    {personName(req.requested_by)} · {req.requested_by?.email || "owner"}{" "}
                    · asked {formatDateTime(req.created_at)}
                  </div>
                </div>
                {req.final_sent_before ? (
                  <StatusBadge kind="user" status="Pending">
                    Sent one before
                  </StatusBadge>
                ) : null}
              </ListRow>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Ready to delete"
        description="Companies pending deletion whose 30 days are up. Delete them, or restore them."
      >
        {!data ? (
          error ? null : (
            <SectionSkeleton rows={1} />
          )
        ) : data.ready_to_delete.length === 0 ? (
          <EmptyState title="Nothing to delete" />
        ) : (
          <div className="space-y-2">
            {data.ready_to_delete.map((company) => (
              <ListRow
                key={company.id}
                href={`/operator/companies/${company.id}`}
                returnTo={false}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{company.name}</div>
                  <div className="truncate text-xs text-muted">
                    Deletion date passed on {formatDate(company.next_status_at)}
                  </div>
                </div>
                <StatusBadge kind="company" status={companyStatusLabel(company.status)} />
              </ListRow>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Timers in the next 7 days">
        {!data ? (
          error ? null : (
            <SectionSkeleton rows={2} />
          )
        ) : data.timers_7d.length === 0 ? (
          <EmptyState title="No timers due" />
        ) : (
          <div className="space-y-2">
            {data.timers_7d.map((company) => (
              <ListRow
                key={company.id}
                href={`/operator/companies/${company.id}`}
                returnTo={false}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{company.name}</div>
                  <div className="truncate text-xs text-muted">
                    {company.status === "denied" ? "Clears on" : "Moves on"}{" "}
                    {formatDateTime(company.next_status_at)}
                  </div>
                </div>
                <StatusBadge kind="company" status={companyStatusLabel(company.status)} />
              </ListRow>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Deleted in the last 30 days"
        description="Kept as a tombstone. A deleted company’s slug stays reserved until the date shown; a cleared sign-up’s is free at once."
      >
        {!data ? (
          error ? null : (
            <SectionSkeleton rows={1} />
          )
        ) : data.recently_deleted.length === 0 ? (
          <EmptyState title="No companies deleted" />
        ) : (
          <div className="space-y-2">
            {data.recently_deleted.map((stone) => (
              <ListRow
                key={stone.company_id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{stone.name}</div>
                  <div className="truncate text-xs text-muted">
                    {stone.cleared
                      ? `${stone.slug} · cleared ${formatDate(stone.deleted_at)} · slug free`
                      : `${stone.slug} · deleted ${formatDate(stone.deleted_at)} · slug reserved until ${formatDate(stone.slug_reserved_until)}`}
                  </div>
                </div>
              </ListRow>
            ))}
          </div>
        )}
      </SectionCard>
    </OperatorFrame>
  );
}
