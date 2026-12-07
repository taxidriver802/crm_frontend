"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OperatorFrame } from "@/components/operator/operator-frame";
import { PageToolbar } from "@/components/page-toolbar";
import { Segmented } from "@/components/ui/segmented";
import { DataTable, Td } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/error-boundary";
import { TableRowSkeleton } from "@/components/loading/loadingSkeletons";
import { Icon } from "@/components/icons";
import { formatBytes, formatDate, formatDateTime } from "@/lib/helper";
import {
  COMPANY_STATUS_LABEL,
  COMPANY_STATUS_ORDER,
  companyStatusLabel,
  isSignedOut,
  operatorApi,
  personName,
} from "@/lib/operator";

const COLUMNS = [
  "Company",
  "Status",
  "Owner",
  "Seats",
  "Last sign-in",
  "Storage",
  "Created",
];

export default function OperatorCompaniesPage() {
  return (
    <Suspense fallback={null}>
      <CompaniesContent />
    </Suspense>
  );
}

function CompaniesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requested = searchParams.get("status");
  const status = requested && COMPANY_STATUS_LABEL[requested] ? requested : "all";

  const [companies, setCompanies] = useState(null);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  async function load() {
    try {
      const data = await operatorApi("/companies");
      setError("");
      setCompanies(data.companies ?? []);
    } catch (err) {
      if (isSignedOut(err)) return router.replace("/operator/login");
      setError("Failed to load companies.");
      setCompanies((current) => current ?? []);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setStatus(next) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("status");
    else params.set("status", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  const statusOptions = useMemo(() => {
    const counts = {};
    for (const company of companies ?? [])
      counts[company.status] = (counts[company.status] ?? 0) + 1;
    return [
      { value: "all", label: "All", count: companies?.length },
      ...COMPANY_STATUS_ORDER.map((value) => ({
        value,
        label: companyStatusLabel(value),
        count: companies ? (counts[value] ?? 0) : undefined,
      })),
    ];
  }, [companies]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (companies ?? []).filter(
      (company) =>
        (status === "all" || company.status === status) &&
        (!q || company.name.toLowerCase().includes(q) || company.slug.includes(q)),
    );
  }, [companies, status, searchQuery]);

  return (
    <OperatorFrame
      title="Companies"
      description={companies ? `${filtered.length} in this view` : "Loading…"}
    >
      {error ? <Alert variant="inline">{error}</Alert> : null}

      <Segmented
        className="w-full min-w-0"
        aria-label="Company status"
        value={status}
        onChange={setStatus}
        options={statusOptions}
      />

      <PageToolbar
        search={
          <input
            className="input w-full min-w-0 flex-1 basis-48"
            placeholder="Search name or slug…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search companies"
          />
        }
        refresh={
          <button
            type="button"
            className="icon-btn"
            onClick={load}
            disabled={companies === null}
            title="Refresh"
            aria-label="Refresh"
          >
            <Icon name="refreshCcw" className="h-4 w-4" />
          </button>
        }
      />

      {companies === null ? (
        <DataTable>
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }).map((_, i) => (
              <TableRowSkeleton key={i} cols={COLUMNS.length} />
            ))}
          </tbody>
        </DataTable>
      ) : companies.length === 0 ? (
        <EmptyState title="No companies found yet" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No companies match the selected filters" />
      ) : (
        <DataTable>
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((company) => (
              <tr key={company.id}>
                <Td primary label="Company" className="align-top">
                  <div className="min-w-0">
                    <Link
                      href={`/operator/companies/${company.id}`}
                      className="text-link font-medium md:truncate"
                    >
                      {company.name}
                    </Link>
                    <div className="text-xs text-muted sm:text-sm md:truncate">
                      {company.slug}
                    </div>
                  </div>
                </Td>
                <Td label="Status" className="align-top">
                  <StatusBadge
                    kind="company"
                    status={companyStatusLabel(company.status)}
                  />
                  {company.clears_at ? (
                    <div className="mt-1 text-xs text-muted">
                      Clears on {formatDate(company.clears_at)}
                    </div>
                  ) : company.next_status_at ? (
                    <div className="mt-1 text-xs text-muted">
                      Moves on {formatDate(company.next_status_at)}
                    </div>
                  ) : null}
                </Td>
                <Td label="Owner" className="align-top">
                  <div className="md:truncate">{personName(company.owner)}</div>
                  <div className="text-xs text-muted md:truncate">
                    {company.owner?.email}
                  </div>
                </Td>
                <Td label="Seats" className="align-top">
                  {company.seats.active}
                  {company.seats.invited ? (
                    <span className="text-xs text-muted">
                      {" "}
                      · {company.seats.invited} invited
                    </span>
                  ) : null}
                </Td>
                <Td label="Last sign-in" className="align-top">
                  {formatDateTime(company.last_sign_in_at)}
                </Td>
                <Td label="Storage" className="align-top">
                  {formatBytes(company.storage_bytes)}
                </Td>
                <Td label="Created" className="align-top">
                  {formatDate(company.created_at)}
                </Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </OperatorFrame>
  );
}
