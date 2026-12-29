/**
 * @fileoverview Zod validation schema for theatre snapshot input data.
 */

import {z} from "zod";
import {LocationSchema, NonEmptyStringSchema} from "@noovies-tickets/common";

/**
 * Validates the data used to build a point-in-time theatre snapshot: the
 * theatre's name plus its location, flattened.
 */
export const TheatreSnapshotInputSchema = LocationSchema
    .omit({coordinates: true})
    .extend({
        name: NonEmptyStringSchema.max(255, "Must be 255 characters or less."),
    });

/**
 * Type definition for theatre snapshot input, inferred from the validation schema.
 */
export type TheatreSnapshotInputData = z.infer<typeof TheatreSnapshotInputSchema>;
