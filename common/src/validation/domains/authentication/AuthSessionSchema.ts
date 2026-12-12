/**
 * @fileoverview Zod schema for the session timing returned alongside an authenticated user.
 */

import {z} from "zod";
import {ISO8601StringSchema} from "../../schema/date-time/ISO8601StringSchema";

/**
 * Session timing returned by the login and refresh endpoints.
 *
 * Clients cannot read the API's cookies when the frontend and API are on different domains,
 * so the values the client needs for scheduling are sent in the response body instead.
 */
export const AuthSessionSchema = z.object({
    /** UTC ISO 8601 time after which the client should refresh its credentials. */
    refreshBy: ISO8601StringSchema,
    /** UTC ISO 8601 time at which the current auth token cookie expires. */
    expiresAt: ISO8601StringSchema,
});

/** Session timing for an authenticated user. */
export type AuthSession = z.infer<typeof AuthSessionSchema>;
