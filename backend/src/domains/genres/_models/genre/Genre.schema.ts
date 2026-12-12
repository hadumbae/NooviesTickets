/**
 * @fileoverview Mongoose schema definition for the Genre collection.
 */

import {Schema} from "mongoose";
import type {GenreSchemaFields} from "./Genre.types.js";
import {CloudinaryImageSchema} from "@/shared/_models/cloudinary-image/CloudinaryImage";
import {SlugSchemaTypeOptions} from "@/shared/_models/SlugSchemaTypeOptions";

/** Mongoose schema for persistent Genre documents. */
export const GenreSchema = new Schema<GenreSchemaFields>({
    name: {
        type: String,
        required: [true, "Name is required."],
        unique: [true, "Name must be unique."],
        minlength: [3, "Must be at least 3 characters."],
        maxlength: [150, "Must be 150 characters or less."],
        trim: true,
    },

    description: {
        type: String,
        required: [true, "Description is required."],
        minlength: [1, "Description must not be an empty string."],
        maxlength: [1000, "Description must be 1000 characters or less."],
        trim: true,
    },

    image: {
        type: CloudinaryImageSchema,
        default: null,
    },

    movieCount: {
        type: Number,
        default: 0,
        validate: {
            message: "Must be a non-negative integer.",
            validator: (val?: number) => val !== undefined ? (Number.isInteger(val) && val >= 0) : true,
        },
    },

    isFeatured: {
        type: Boolean,
        default: false,
    },

    slug: SlugSchemaTypeOptions,
}, {timestamps: true});