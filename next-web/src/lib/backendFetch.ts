import "server-only";
import { cookies } from "next/headers";
import { getApiUrl, getSiteOrigin } from "./env";

/**
 * Calls Express directly from server code (server components, server functions).
 *
 * A server-side fetch is the server's own request, so it doesn't carry the visitor's
 * cookies by itself: this copies them from the incoming request. Browser code should
 * call `/api/...` instead, which goes through the rewrite in `next.config.ts`.
 */
export async function backendFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);

  const cookieHeader = (await cookies()).toString();
  if (cookieHeader) headers.set("cookie", cookieHeader);
  headers.set("origin", getSiteOrigin());

  return fetch(`${getApiUrl()}${path}`, { ...init, headers });
}
