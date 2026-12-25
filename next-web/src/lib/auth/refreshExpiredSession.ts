import type { NextRequest } from "next/server";
import type { CookieChanges } from "@/lib/auth/applyCookieChanges";
import { copySetCookiesToRequest } from "@/lib/auth/copySetCookiesToRequest";
import { refreshSession } from "@/lib/auth/refreshSession";

/**
 * `authToken` expires after minutes and its cookie disappears with it. If only
 * `refreshToken` is left, swap it for new cookies before the request continues.
 *
 * Skips `/api/auth/*`: login, logout and refresh handle tokens themselves. Concurrent
 * requests may all refresh at once; the backend's reuse grace window allows that.
 */
export async function refreshExpiredSession(request: NextRequest): Promise<CookieChanges> {
  const refreshToken = request.cookies.get("refreshToken")?.value;
  const needsRefresh =
    !request.nextUrl.pathname.startsWith("/api/auth/") && !request.cookies.has("authToken") && refreshToken;

  if (!needsRefresh) return { setCookies: [], clearSession: false };

  const result = await refreshSession(refreshToken);

  if (result.status === "refreshed") {
    copySetCookiesToRequest(request, result.setCookies);
    return { setCookies: result.setCookies, clearSession: false };
  }

  if (result.status === "rejected") {
    request.cookies.delete("refreshToken");
    return { setCookies: [], clearSession: true };
  }

  return { setCookies: [], clearSession: false };
}
