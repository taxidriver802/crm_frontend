"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { AuthFrame } from "@/components/auth/auth-frame";
import { writeStoredCompanySlug } from "@/lib/company-slug";
import { useThemeController } from "@/components/theme/theme-controller";

const NOT_VALID = {
  expired: "This link has expired. Links last 24 hours.",
  superseded: "A newer link was sent after this one. Use the newest one.",
  used: "This link has already been used.",
  invalid: "This link isn’t valid.",
};

/** Statuses a company's staff can sign in to. */
const READY = new Set(["trial", "active", "past_due"]);

/**
 * Confirms a new owner's email from the link sent at sign-up
 * (PLAN_operator.md §7). The company then waits for review, or, when it
 * signed up with a code, is ready to sign in to.
 */
function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const { setCompanyPaletteId } = useThemeController();
  const token = useMemo(() => searchParams.get("token") || "", [searchParams]);

  // "" while checking, then "confirmed" or why not.
  const [status, setStatus] = useState(token ? "" : "invalid");
  const [company, setCompany] = useState(null);
  const [companyBrand, setCompanyBrand] = useState(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "omit",
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.status === 429) {
          setStatus("limited");
          return;
        }
        if (!data?.ok) {
          // Only a status the server named is about the link; anything else
          // is a failure of ours, not a bad link.
          setStatus(NOT_VALID[data?.status] ? data.status : "failed");
          return;
        }
        if (data.company?.slug) {
          writeStoredCompanySlug(data.company.slug);
          const brandRes = await fetch(
            `/api/public/companies/${encodeURIComponent(data.company.slug)}`,
            { credentials: "omit" },
          );
          const brandData = await brandRes.json().catch(() => ({}));
          if (!cancelled && brandRes.ok && brandData.company) {
            setCompanyBrand(brandData.company);
            if (brandData.company.palette_id)
              setCompanyPaletteId(brandData.company.palette_id);
          }
        }
        if (cancelled) return;
        setCompany(data.company || null);
        setStatus("confirmed");
      } catch {
        if (!cancelled) setStatus("offline");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, setCompanyPaletteId]);

  const ready = status === "confirmed" && READY.has(company?.status);
  const name = companyBrand?.name || "the company";

  return (
    <AuthFrame
      title="Confirm your email"
      company={companyBrand}
      pending={status === ""}
      description={
        status === "confirmed"
          ? `Thanks for signing up ${name}.`
          : "Confirming the email address you signed up with."
      }
    >
      {status === "" ? (
        <div className="text-sm text-muted">Checking the link…</div>
      ) : status === "confirmed" ? (
        <div className="space-y-4" data-testid="verify-confirmed">
          {ready ? (
            <>
              <Alert tone="success">Your email is confirmed and {name} is ready.</Alert>
              <Link
                href={`/login?company=${encodeURIComponent(company.slug)}`}
                className="btn btn-primary w-full"
              >
                Sign in
              </Link>
            </>
          ) : company?.status === "pending" ? (
            <Alert tone="success">
              Your email is confirmed. We’ll review {name} and email you when it’s ready,
              usually within a working day.
            </Alert>
          ) : (
            <Alert tone="success">Your email is confirmed.</Alert>
          )}
          {ready ? null : (
            <p className="text-center text-sm text-muted">
              <Link href="/login" className="font-medium text-accent">
                Back to sign in
              </Link>
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4" data-testid="verify-unavailable">
          <Alert variant="inline">
            {status === "limited"
              ? "Too many attempts. Wait a few minutes and try again."
              : status === "offline"
                ? "Couldn’t reach Joist. Check your connection and try again."
                : status === "failed"
                  ? "Couldn’t confirm your email just now. Open the link again in a minute."
                  : NOT_VALID[status] || NOT_VALID.invalid}
          </Alert>
          {status === "expired" || status === "superseded" || status === "invalid" ? (
            <p className="text-sm text-muted">
              To get a new link, sign in with the email and password you signed up with.
            </p>
          ) : null}
          <Link href="/login" className="btn btn-primary w-full">
            Sign in
          </Link>
        </div>
      )}
    </AuthFrame>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthFrame title="Confirm your email" description="Loading…" pending>
          <div className="text-sm text-muted">Loading…</div>
        </AuthFrame>
      }
    >
      <VerifyEmailInner />
    </Suspense>
  );
}
