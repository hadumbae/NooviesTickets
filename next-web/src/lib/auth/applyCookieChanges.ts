import type { NextResponse } from "next/server";

/** What `proxy.ts` decided to do with the browser's auth cookies on this request. */
export type CookieChanges = {
  /** Set-Cookie headers from a refresh, passed to the browser unchanged. */
  setCookies: string[];
  /** The session is over: delete both cookies. */
  clearSession: boolean;
};

/** Applies the cookie changes to the response going back to the browser. */
export function applyCookieChanges(response: NextResponse, { setCookies, clearSession }: CookieChanges): void {
  // Unchanged, so the backend's httpOnly, maxAge and sameSite settings carry through.
  for (const raw of setCookies) response.headers.append("set-cookie", raw);

  if (clearSession) {
    response.cookies.delete("authToken");
    response.cookies.delete("refreshToken");
  }
}
