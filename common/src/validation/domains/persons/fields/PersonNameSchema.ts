/**
 * @fileoverview Zod schema and type definition for a person's name.
 */

import {z} from "zod";
import {TrimmedStringSchema} from "../../../schema/strings/TrimmedStringSchema";

/** Zod schema for validating a person's name string. */
export const PersonNameSchema = TrimmedStringSchema
    .min(3, "Min. 3 Chars")
    .max(255, "Max. 255 Chars");

/** TypeScript type for a person's name inferred from PersonNameSchema. */
export type PersonName = z.infer<typeof PersonNameSchema>;
