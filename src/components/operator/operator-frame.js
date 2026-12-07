"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { JoistLockup } from "@/components/brand/joist";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Icon } from "@/components/icons";
import { Alert } from "@/components/ui/alert";
import { cx } from "@/lib/cx";
import { isSignedOut, operatorApi } from "@/lib/operator";

const NAV = [
  { href: "/operator", label: "Overview" },
  { href: "/operator/companies", label: "Companies" },
  { href: "/operator/account", label: "Account" },
];

function isActive(pathname, href) {
  if (href === "/operator") return pathname === "/operator";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The holder for the operator's pages after sign-in: the CRM shell's top bar
 * and content area (the same classes), without a company's rail, search or
 * notifications. The operator has no company.
 *
 * Checks the operator session once; without one, goes to /operator/login.
 */
export function OperatorFrame({ title, description, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [operator, setOperator] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    operatorApi("/auth/me")
      .then((data) => {
        if (!cancelled) setOperator(data.operator);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isSignedOut(err)) router.replace("/operator/login");
        else setError("Failed to load your sign-in.");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function signOut() {
    setSigningOut(true);
    try {
      await operatorApi("/auth/logout", { method: "POST" });
    } finally {
      router.replace("/operator/login");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-app text-main">
      <header className="topbar" role="banner">
        <div className="topbar-left">
          <Link href="/operator" className="topbar-brand" aria-label="Operator overview">
            <JoistLockup size={22} />
          </Link>
          <div className="topbar-title">
            {title ? <h1 className="topbar-h1">{title}</h1> : null}
            {description ? <p className="topbar-sub">{description}</p> : null}
          </div>
        </div>

        <div className="topbar-right">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            className="icon-btn icon-btn-quiet"
            onClick={signOut}
            disabled={signingOut}
            title={operator?.email ? `Sign out ${operator.email}` : "Sign out"}
            aria-label="Sign out"
          >
            <Icon name="logOut" className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="workspace-main" id="main">
        <div className="page-wrap">
          <div className="page-stack">
            <nav aria-label="Operator" className="flex gap-4">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={cx(
                    "text-sm font-medium",
                    isActive(pathname, item.href)
                      ? "text-main"
                      : "text-muted hover:text-main",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            {error ? <Alert variant="inline">{error}</Alert> : null}
            {operator ? children : null}
          </div>
        </div>
      </main>
    </div>
  );
}
