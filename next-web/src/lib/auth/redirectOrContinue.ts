import { NextResponse, type NextRequest } from "next/server";
import { GUEST_ONLY_PREFIXES, matchesPrefix, PROTECTED_PREFIXES } from "@/lib/auth/authRoutes";
import { getSiteOrigin } from "@/lib/env";

/**
 * Logged-out visitors leave protected pages for `/login?next=…`; logged-in visitors leave
 * login and register for `/`. Anything else continues, carrying the request's cookies as
 * they are now (including any just refreshed) to the render or API call.
 *
 * `/api` requests also get `Origin: SITE_ORIGIN` when they have none: browsers omit it on
 * same-origin GETs, and the backend's CORS check rejects requests without one.
 */
export function redirectOrContinue(request: NextRequest, loggedIn: boolean): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (!loggedIn && matchesPrefix(pathname, PROTECTED_PREFIXES)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (loggedIn && matchesPrefix(pathname, GUEST_ONLY_PREFIXES)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const headers = new Headers(request.headers);
  headers.set("cookie", request.cookies.toString());
  if (pathname.startsWith("/api/") && !headers.has("origin")) headers.set("origin", getSiteOrigin());
  return NextResponse.next({ request: { headers } });
}
