/**
 * @fileoverview Zod schema for a user's public unique code.
 */

import {z} from "zod";
import {StringValueSchema} from "../../../schema/strings/StringValueSchema";

/** A user's unique code in the format `USR-XXXXX-XXXXX`. */
export const UserUniqueCodeSchema = StringValueSchema.regex(
    /^USR-[A-Z0-9]{5}-[A-Z0-9]{5}$/,
    {message: "Invalid format. Expected USR-XXXXX-XXXXX (e.g., USR-K9P2W-LM4X1)"},
);

/** A validated user unique code. */
export type UserUniqueCode = z.infer<typeof UserUniqueCodeSchema>;
