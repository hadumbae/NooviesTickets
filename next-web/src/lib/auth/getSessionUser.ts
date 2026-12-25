import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { z } from "zod";
import { generateUserSchema, IDStringSchema } from "@noovies-tickets/common";
import { backendFetch } from "@/lib/backendFetch";

const CurrentUserResponseSchema = z.object({ user: generateUserSchema(IDStringSchema) });

/** The logged-in user, as returned by the backend's `GET /auth/me`. */
export type SessionUser = z.infer<typeof CurrentUserResponseSchema>["user"];

/**
 * Who is logged in, according to the backend. `null` for guests, expired or invalid
 * tokens, and when the backend can't be reached.
 *
 * `cache()` makes this run at most once per request, however many layouts and pages ask.
 * This is the real check; `proxy.ts` only looks at whether cookies exist.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // No token, no point asking. `proxy.ts` has already refreshed an expired one if it could.
  if (!(await cookies()).has("authToken")) return null;

  try {
    const response = await backendFetch("/auth/me");
    if (!response.ok) return null;

    const { data, success } = CurrentUserResponseSchema.safeParse(await response.json());
    if (!success) {
      console.error("Unexpected /auth/me response shape.");
      return null;
    }

    return data.user;
  } catch (error) {
    console.error("Could not reach the backend to check the session.", error);
    return null;
  }
});
