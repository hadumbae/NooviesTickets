import type { NextRequest } from "next/server";

/**
 * Writes the name and value of each `Set-Cookie` header into the request's cookies, so
 * the render or API call handling this same request already sees the new values.
 */
export function copySetCookiesToRequest(request: NextRequest, setCookies: string[]): void {
  for (const raw of setCookies) {
    const [pair] = raw.split(";");
    const separator = pair.indexOf("=");
    request.cookies.set(pair.slice(0, separator).trim(), pair.slice(separator + 1).trim());
  }
}
