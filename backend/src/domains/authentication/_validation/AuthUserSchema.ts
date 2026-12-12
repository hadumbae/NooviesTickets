/**
 * @fileoverview Zod schema and TypeScript type definition for authenticated user entities.
 */

import {z} from "zod";
import {generateUserSchema} from "@noovies-tickets/common";
import {ObjectIdSchema} from "@/shared/_schema/mongoose/ObjectIdSchema";

/** Zod validation schema for authenticated user objects, built from the shared user schema factory. */
export const AuthUserSchema = generateUserSchema(ObjectIdSchema);

/** Represents an authenticated user entity derived from AuthUserSchema. */
export type AuthUser = z.infer<typeof AuthUserSchema>;
