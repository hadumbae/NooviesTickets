import type { NextRequest } from "next/server";
import { applyCookieChanges } from "@/lib/auth/applyCookieChanges";
import { checkLoggedIn } from "@/lib/auth/checkLoggedIn";
import { redirectOrContinue } from "@/lib/auth/redirectOrContinue";
import { refreshExpiredSession } from "@/lib/auth/refreshExpiredSession";

/**
 * Runs before every page and `/api` request. Each step lives in `lib/auth/`.
 *
 * This is convenience, not security: the backend still checks every request.
 * Never import `getSessionUser` here: it uses `next/headers`, which doesn't work in proxy.
 */
export async function proxy(request: NextRequest) {
  const refresh = await refreshExpiredSession(request); // new cookies, or "the session is over"
  const session = await checkLoggedIn(request); // cookie check; real check on login pages
  const response = redirectOrContinue(request, session.loggedIn);

  applyCookieChanges(response, {
    setCookies: refresh.setCookies,
    clearSession: refresh.clearSession || session.clearSession,
  });

  return response;
}

export const config = {
  // Everything except Next's static assets and files with an extension (images, favicon).
  // Must stay a literal here: Next reads it at build time.
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
