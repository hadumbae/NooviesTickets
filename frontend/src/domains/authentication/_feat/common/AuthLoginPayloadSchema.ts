/**
 * @fileoverview Schema for the login and refresh API response payload.
 */

import {z} from "zod";
import {generateAuthLoginPayloadSchema} from "@noovies-tickets/common";
import {UserSchema} from "@/domains/users/_schema/user/UserSchema.ts";

/** Login/refresh response: the authenticated user plus session timing (`refreshBy`, `expiresAt`). */
export const AuthLoginPayloadSchema = generateAuthLoginPayloadSchema(UserSchema);

/** Validated login/refresh response payload. */
export type AuthLoginPayload = z.infer<typeof AuthLoginPayloadSchema>;
