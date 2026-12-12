/**
 * @fileoverview Defines the complete validation schema and type for the User entity.
 */

import {z} from "zod";
import {generateUserSchema, IDStringSchema} from "@noovies-tickets/common";

/** Complete validation schema for the User entity, built from the shared user schema factory. */
export const UserSchema = generateUserSchema(IDStringSchema);

/** Fully validated User entity including roles. */
export type User = z.infer<typeof UserSchema>;
