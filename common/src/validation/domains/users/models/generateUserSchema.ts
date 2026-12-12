/**
 * @fileoverview Factory for the user schema shared by the frontend and backend.
 */

import {z, type ZodTypeAny} from "zod";
import {UserEmailSchema, UserPersonalNameSchema, UserRolesSchema, UserUniqueCodeSchema} from "../fields";
import {UserStatusSchema} from "../UserStatusSchema";

/**
 * Builds the user schema around an ID schema.
 *
 * The frontend passes a string ID schema; the backend passes one that yields a Mongoose `ObjectId`.
 */
export function generateUserSchema<TId extends ZodTypeAny>(idSchema: TId) {
    return z.object({
        _id: idSchema,
        name: UserPersonalNameSchema,
        email: UserEmailSchema,
        uniqueCode: UserUniqueCodeSchema,
        status: UserStatusSchema,
        roles: UserRolesSchema,
    }, {
        required_error: "Required",
        invalid_type_error: "Must be a valid user object.",
    });
}
