/**
 * @fileoverview Mongoose schema definition for the Theatre entity.
 * Serves as the primary data structure for physical cinema locations,
 * integrating branding, capacity, and geospatial data.
 */

import {Schema} from "mongoose";
import {LocationSchema} from "@/shared/_models/location/Location";
import type {TheatreSchemaFields} from "./Theatre.types";
import {SlugSchemaTypeOptions} from "@/shared/_models/SlugSchemaTypeOptions";

/**
 * Mongoose schema for a Theatre.
 */
export const TheatreSchema = new Schema<TheatreSchemaFields>(
    {
        name: {
            type: String,
            trim: true,
            maxlength: [255, "Name must be 255 characters or less."],
            required: [true, "Theatre name is required."],
        },

        slug: SlugSchemaTypeOptions,

        location: {
            type: LocationSchema,
            required: [true, "Physical location metadata is required."],
        },
    },
    {
        timestamps: true,
    }
);