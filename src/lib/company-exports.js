"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

/**
 * A company's exports (PLAN_operator.md §3, step 5), as the owner sees
 * them: in Settings while the company has access, and on the closing page
 * while it is pending deletion. The operator's pages use the labels only.
 */

export const EXPORT_STATUS_LABEL = {
  requested: "Waiting for approval",
  approved: "Preparing",
  building: "Preparing",
  built: "Ready",
  downloaded: "Downloaded",
  failed: "Failed",
  denied: "Not approved",
  expired: "Expired",
  sent: "Sent",
};

export const EXPORT_KIND_LABEL = { self_serve: "Export", final: "Final export" };

export function exportStatusLabel(status) {
  return EXPORT_STATUS_LABEL[status] || status;
}

const PREPARING = new Set(["approved", "building"]);

export function downloadUrl(exp) {
  return `/api/company-export/${encodeURIComponent(exp.id)}/download`;
}

/** Loads the list, and checks again every few seconds while one is being prepared. */
export function useCompanyExports() {
  const [exports, setExports] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api("/company-export");
      setExports(data.exports ?? []);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load exports.");
      setExports((current) => current ?? []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api("/company-export")
      .then((data) => {
        if (!cancelled) setExports(data.exports ?? []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || "Failed to load exports.");
        setExports([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const preparing = (exports ?? []).some((exp) => PREPARING.has(exp.status));
  useEffect(() => {
    if (!preparing) return undefined;
    const timer = window.setInterval(load, 3000);
    return () => window.clearInterval(timer);
  }, [preparing, load]);

  return { exports, error, setError, reload: load };
}
