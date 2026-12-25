import { getApiUrl, getSiteOrigin } from "@/lib/env";

/**
 * Asks the backend whether the `authToken` in `cookieHeader` is valid. If the backend
 * can't be reached, assumes it is, rather than logging people out.
 */
export async function isTokenValid(cookieHeader: string): Promise<boolean> {
  try {
    const response = await fetch(`${getApiUrl()}/auth/me`, {
      headers: { cookie: cookieHeader, origin: getSiteOrigin() },
    });
    return response.ok;
  } catch {
    return true;
  }
}
