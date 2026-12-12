/**
 * @fileoverview Zod schema for a user's email address.
 */

import {z} from "zod";
import {EmailStringSchema} from "../../../schema/strings/EmailStringSchema";

/** A user's email address, up to 255 characters. */
export const UserEmailSchema = EmailStringSchema.max(255, "Max. 255 Characters");

/** A validated user email. */
export type UserEmail = z.infer<typeof UserEmailSchema>;
