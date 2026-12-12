/**
 * @fileoverview Zod schema for the roles a user holds.
 */

import {z} from "zod";
import {UserRoleSchema} from "../UserRoleSchema";

/** Roles a user holds: at least one, always including the base `USER` role. */
export const UserRolesSchema = z
    .array(UserRoleSchema, {required_error: "Required", invalid_type_error: "Must be an array of user roles."})
    .min(1, "Must have at least one role.")
    .refine((values) => values.includes("USER"), "Must include the 'USER' role.");

/** A validated list of user roles. */
export type UserRoles = z.infer<typeof UserRolesSchema>;
