/**
 * @fileoverview Zod schema for a user's personal name.
 */

import {z} from "zod";
import {StringValueSchema} from "../../../schema/strings/StringValueSchema";

/** A user's display name: trimmed, 3 to 255 characters. */
export const UserPersonalNameSchema = StringValueSchema
    .trim()
    .min(3, "Min. 3 Characters")
    .max(255, "Max. 255 Characters");

/** A validated user name. */
export type UserPersonalName = z.infer<typeof UserPersonalNameSchema>;
