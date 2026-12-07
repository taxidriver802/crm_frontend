import { NextResponse } from "next/server";

/**
 * Two jobs, in this order:
 *
 * 1. Keep the operator's pages on their own hostname (PLAN_operator.md §5).
 *    OPERATOR_HOST is that hostname, for example operator.jasoncox.dev.
 *      - On it, only /operator pages, /api/operator and static files are
 *        served; anything else goes to /operator.
 *      - On every other host, /operator and /api/operator answer 404.
 *    Without OPERATOR_HOST: in production the operator pages are off
 *    everywhere; in development they work on any host (localhost).
 *    This is a convenience boundary. The real one is in the backend:
 *    Cloudflare Access on the operator hostname, its assertion checked by
 *    crm_backend, and the operator's own sign-in.
 *
 * 2. The staff app's sign-in redirects, unchanged: no token on a protected
 *    route goes to /login; a token on /login or /register goes to /dashboard.
 */

// Staff routes that need a sign-in, and the sign-in pages themselves.
const PROTECTED_ROUTES = [
  "/dashboard",
  "/leads",
  "/tasks",
  "/files",
  "/notifications",
  "/jobs",
  "/settings",
];

function hostOf(request) {
  const raw =
    request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  return raw.split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

function isOperatorPath(pathname) {
  return (
    pathname === "/operator" ||
    pathname.startsWith("/operator/") ||
    pathname === "/api/operator" ||
    pathname.startsWith("/api/operator/")
  );
}

function notFound() {
  return new NextResponse("Not found", { status: 404 });
}

/** Null when the request may go on to the staff app's own rules. */
function operatorHostRule(request) {
  const { pathname } = request.nextUrl;
  const operatorHost = (process.env.OPERATOR_HOST || "").trim().toLowerCase();

  if (!operatorHost) {
    if (process.env.NODE_ENV === "production" && isOperatorPath(pathname))
      return notFound();
    return isOperatorPath(pathname) ? NextResponse.next() : null;
  }

  if (hostOf(request) !== operatorHost) {
    return isOperatorPath(pathname) ? notFound() : null;
  }

  // On the operator hostname.
  if (isOperatorPath(pathname)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return notFound();
  // Icons, the manifest and other files in public/.
  if (/\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next();
  // Built from the host the request came in on: behind the tunnel,
  // request.url can name the internal address instead.
  const proto = (
    request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.replace(":", "")
  )
    .split(",")[0]
    .trim();
  const port =
    request.nextUrl.port && !request.headers.get("x-forwarded-host")
      ? `:${request.nextUrl.port}`
      : "";
  return NextResponse.redirect(new URL("/operator", `${proto}://${operatorHost}${port}`));
}

function staffSignInRule(request) {
  const token = request.cookies.get("access_token")?.value;
  const pathname = request.nextUrl.pathname;
  const isAuthEntry = pathname === "/login" || pathname === "/register";
  const isProtected = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));

  // If not logged in, block protected routes
  if (!token && isProtected) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // If logged in, don't allow /login
  if (token && isAuthEntry) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export function proxy(request) {
  return operatorHostRule(request) ?? staffSignInRule(request);
}

// Every path but Next's own build output: on the operator hostname the host
// rule has to see every page and API path.
export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
