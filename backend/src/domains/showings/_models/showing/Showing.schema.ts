/**
 * @fileoverview Defines the Mongoose schema and model for movie showings.
 */

import {Schema, type SchemaDefinitionProperty} from "mongoose";
import {ShowingStatusConstant, ISO6391CodeConstant} from "@noovies-tickets/common";
import type {ShowingSchemaFields} from "./Showing.types.js";
import {SlugSchemaTypeOptions} from "@/shared/_models/SlugSchemaTypeOptions.js";
import {ShowingConfigSchema} from "@/domains/showings/_models/showing-config/ShowingConfig.schema.js";
import {LocationSchema} from "@/shared/_models/location/Location.js";
import {IsDeletedSchemaTypeOptions} from "@/shared/_models/IsDeletedSchemaTypeOptions.js";
import {DeletedAtSchemaTypeOptions} from "@/shared/_models/DeletedAtSchemaTypeOptions.js";
import type {ModelSoftDeleteMethods} from "@/shared/_types/model/ModelSoftDelete";
import {IANAZone} from "luxon";
import type {SoftDeleteSchemaModel} from "@/shared/_types";
import {TheatreSnapshotSchema} from "@/domains/theatres/_models/theatre-snapshot";

/** Mongoose model type for the Showing collection including soft-delete methods. */
export type ShowingSchemaModel = SoftDeleteSchemaModel<ShowingSchemaFields>;

const LanguageDefinition: SchemaDefinitionProperty = {
    type: String,
    enum: {values: ISO6391CodeConstant, message: "Invalid ISO-639-1 code."},
    required: [true, "Required."],
};

/** Mongoose schema definition for movie showings. */
export const ShowingSchema = new Schema<ShowingSchemaFields, ShowingSchemaModel, ModelSoftDeleteMethods<ShowingSchemaFields>>(
    {
        /** The movie being shown. Changing it regenerates the slug. */
        movie: {
            type: Schema.Types.ObjectId,
            ref: "Movie",
            required: true,
        },

        /** The theatre hosting the showing. Changing it re-copies the theatre's location. */
        theatre: {
            type: Schema.Types.ObjectId,
            ref: "Theatre",
            required: true,
        },

        /** The screen it plays on; its seats become the showing's seat maps on create. */
        screen: {
            type: Schema.Types.ObjectId,
            ref: "TheatreScreen",
            required: true,
        },

        /** When the showing starts. Bookings close at this time. */
        startTime: {
            type: Date,
            required: [true, "Start Time is required."],
        },

        /** When the showing ends; must be after the start time. */
        endTime: {
            type: Date,
            required: [true, "End Time is required."],
            validate: {
                validator(value: Date) {
                    return value > this.startTime;
                },
                message: "End Time must be later than Start Time.",
            },
        },

        /** IANA zone the showing's times are shown in, e.g. `Asia/Bangkok`. */
        timezone: {
            type: String,
            required: [true, "`Timezone` is required."],
            validate: {
                validator: (value: any) => IANAZone.isValidZone(value),
                message: (props: any) => `Invalid timezone. Received: ${props.value}`,
            },
        },

        /** Price of one general-admission ticket. Reserved seats use their seat map's price instead. */
        ticketPrice: {
            type: Number,
            min: [0.01, "Ticket Price must be greater than 0."],
            required: true,
        },

        /** Spoken language, as an ISO 639-1 code. */
        language: LanguageDefinition,

        /** Subtitle languages, as ISO 639-1 codes; at least one. */
        subtitleLanguages: {
            type: [LanguageDefinition],
            validate: {
                validator(langs) {
                    return Array.isArray(langs) && langs.length > 0;
                },
                message: "Must be a non-empty array of ISO-639-1 codes.",
            },
            required: [true, "Subtitle languages are required."],
        },

        /**
         * The theatre's name and address when the showing was created. Never changes, so
         * reservations and listings keep the original details even if the theatre is edited.
         */
        theatreSnapshot: {
            type: TheatreSnapshotSchema,
            immutable: true,
            required: [true, "Theatre snapshot is required."],
        },

        /** Lifecycle status. Only `SCHEDULED` showings can be booked. */
        status: {
            type: String,
            enum: {
                values: ShowingStatusConstant,
                message: "Invalid Showing status.",
            },
            required: [true, "Status is required."],
            default: "SCHEDULED",
        },

        /**
         * Booking switches: `isActive` opens the showing for booking, `canReserveSeats` picks
         * reserved seats over general admission, and `isSpecialEvent` flags it for listings.
         */
        config: {
            type: ShowingConfigSchema,
            required: [true, "Config is required."],
        },

        /** Copy of the theatre's location, kept in step when the theatre changes. */
        location: LocationSchema,

        /** URL slug, generated from the movie title. */
        slug: SlugSchemaTypeOptions,

        /**
         * Bumped by every general-admission booking, inside its transaction. Two bookings for the
         * same showing then write the same document, so they conflict and run one after the other,
         * and the second sees the first's tickets when it counts. Never read; hidden from queries.
         */
        bookingLock: {
            type: Number,
            select: false,
        },

        /** Soft-delete flag. Deleted showings are hidden from find queries. */
        isDeleted: IsDeletedSchemaTypeOptions,

        /** When the showing was soft-deleted, or null. */
        deletedAt: DeletedAtSchemaTypeOptions,
    },
    {
        // Adds `createdAt` and `updatedAt`.
        timestamps: true,
    }
);