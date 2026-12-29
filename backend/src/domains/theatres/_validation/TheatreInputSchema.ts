/**
 * @fileoverview Validation schema and type definitions for theatre input data.
 */

import { z } from "zod";
import {LocationSchema, NonEmptyStringSchema} from "@noovies-tickets/common";

/**
 * Zod validation schema for creating or updating a theatre.
 * Enforces constraints on name length and geographic location data.
 */
export const TheatreInputSchema = z.object({
    name: NonEmptyStringSchema.max(255, "Must be 255 characters or less."),
    location: LocationSchema,
});

/**
 * Type definition for theatre input data, inferred from the validation schema.
 */
export type TheatreInputData = z.infer<typeof TheatreInputSchema>;