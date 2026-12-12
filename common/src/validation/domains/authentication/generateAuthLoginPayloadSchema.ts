/**
 * @fileoverview Factory for the login and refresh response payload schema.
 */

import {z, type ZodTypeAny} from "zod";
import {AuthSessionSchema} from "./AuthSessionSchema";

/**
 * Builds the login/refresh payload schema around a caller-supplied user schema.
 *
 * The backend and frontend each validate users with their own schema, so the user part is
 * injected while the session timing stays shared.
 */
export function generateAuthLoginPayloadSchema<TUser extends ZodTypeAny>(userSchema: TUser) {
    return AuthSessionSchema.extend({
        user: userSchema,
    });
}

/** Login/refresh payload type for a given user schema. */
export type AuthLoginPayload<TUser extends ZodTypeAny> = z.infer<ReturnType<typeof generateAuthLoginPayloadSchema<TUser>>>;
