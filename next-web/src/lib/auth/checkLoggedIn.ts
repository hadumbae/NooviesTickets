import type { NextRequest } from "next/server";
import { GUEST_ONLY_PREFIXES, matchesPrefix } from "@/lib/auth/authRoutes";
import { isTokenValid } from "@/lib/auth/isTokenValid";

type LoggedInResult = { loggedIn: boolean; clearSession: boolean };

/**
 * Logged in means an `authToken` cookie exists: cheap enough for every request.
 *
 * On guest-only pages (login, register) the token is also checked with the backend.
 * Otherwise a stale or invalid cookie would redirect `/login` to `/` forever, and the
 * user could never log in again.
 */
export async function checkLoggedIn(request: NextRequest): Promise<LoggedInResult> {
  if (!request.cookies.has("authToken")) return { loggedIn: false, clearSession: false };

  if (!matchesPrefix(request.nextUrl.pathname, GUEST_ONLY_PREFIXES)) return { loggedIn: true, clearSession: false };

  if (await isTokenValid(request.headers.get("cookie") ?? "")) return { loggedIn: true, clearSession: false };

  request.cookies.delete("authToken");
  return { loggedIn: false, clearSession: true };
}
