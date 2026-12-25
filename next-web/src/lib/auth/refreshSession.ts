import { getApiUrl, getSiteOrigin } from "@/lib/env";

export type RefreshResult =
  | { status: "refreshed"; setCookies: string[] }
  | { status: "rejected" } // refresh token expired or revoked: the session is over
  | { status: "unavailable" }; // backend unreachable or erroring: leave the cookies alone

/** Exchanges a refresh token for new auth cookies. The backend rotates both. */
export async function refreshSession(refreshToken: string): Promise<RefreshResult> {
  try {
    const response = await fetch(`${getApiUrl()}/auth/refresh`, {
      method: "POST",
      headers: { cookie: `refreshToken=${refreshToken}`, origin: getSiteOrigin() },
    });

    if (response.ok) return { status: "refreshed", setCookies: response.headers.getSetCookie() };
    return response.status === 401 || response.status === 403 ? { status: "rejected" } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}
