/**
 * @fileoverview Validation schema and types for Person input data.
 * Enforces constraints for name, biography, date of birth, and nationality.
 */

import {z} from "zod";
import {
    ISO3166Alpha2CountryCodeSchema,
    NonFutureDateStringSchema,
    PersonBiographySchema,
    PersonNameSchema,
    UTCDateOnlySchema,
} from "@noovies-tickets/common";

/** Zod schema for creating or updating a person. Field rules come from the shared Person field schemas. */
export const PersonInputSchema = z.object({
    /** 3-255 characters, trimmed. */
    name: PersonNameSchema,
    /** 1-1000 characters, trimmed. */
    biography: PersonBiographySchema,
    /** `YYYY-MM-DD`, not in the future, converted to a UTC date. */
    dob: NonFutureDateStringSchema.pipe(UTCDateOnlySchema),
    /** Valid ISO 3166-1 alpha-2 code. */
    nationality: ISO3166Alpha2CountryCodeSchema,
});

/** Validated person input. */
export type PersonInputData = z.infer<typeof PersonInputSchema>;
