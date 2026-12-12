/**
 * @fileoverview Defines the validation schema and type for user login credentials.
 */

import {z} from "zod";
import {PasswordInputSchema, UserEmailSchema} from "@noovies-tickets/common";

/** Zod schema for validating user login input data. */
export const UserLoginInputSchema = z.object({
    email: UserEmailSchema,
    password: PasswordInputSchema,
});

/** Type definition for user login input derived from the Zod schema. */
export type UserLoginInput = z.infer<typeof UserLoginInputSchema>;
