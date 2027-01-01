/**
 * @fileoverview Type definitions for the Showing domain model and its populated variants.
 */

import {Types} from "mongoose";
import type {TheatreScreenSchemaFields} from "@/domains/theatre-screens/_models/theatre-screen/TheatreScreen.types";
import type {ShowingStatus} from "@noovies-tickets/common";
import type {TheatreSchemaFields} from "@/domains/theatres/_models/theatre";
import type {ISO6391LanguageCode} from "@noovies-tickets/common";
import type {MovieWithGenres} from "@/domains/movies/_models/movie/Movie.types";
import type {ShowingConfigSchemaFields} from "@/domains/showings/_models/showing-config/ShowingConfig.types.js";
import type {LocationSchemaFields} from "@/shared/_models/location/LocationSchemaFields";
import type {BaseSoftDeleteModel} from "@/shared/_types/model/BaseModel";
import type {IANATimezone} from "@noovies-tickets/common";
import type {TheatreSnapshotSchemaFields} from "@/domains/theatres/_models/theatre-snapshot";

/** Core schema fields for a theatre showing. */
export type ShowingSchemaFields = BaseSoftDeleteModel & {
    /** When the showing starts. Bookings close at this time. */
    startTime: Date;
    /** When the showing ends; after `startTime`. */
    endTime: Date;
    /** IANA zone the showing's times are shown in. */
    timezone: IANATimezone;
    /** Price of one general-admission ticket. */
    ticketPrice: number;
    /** Spoken language (ISO 639-1). */
    language: ISO6391LanguageCode;
    /** Subtitle languages (ISO 639-1); at least one. */
    subtitleLanguages: ISO6391LanguageCode[];
    /** The movie being shown. */
    movie: Types.ObjectId;
    /** The theatre hosting the showing. */
    theatre: Types.ObjectId;
    /** The screen it plays on. */
    screen: Types.ObjectId;
    /** Lifecycle status. Only `SCHEDULED` showings can be booked. */
    status: ShowingStatus;
    /** Booking switches: active, reserved seating, special event. */
    config: ShowingConfigSchemaFields;
    /** Copy of the theatre's location. */
    location: LocationSchemaFields;
    /** URL slug, generated from the movie title. */
    slug: string;
    /** The theatre's details when the showing was created; never changes. */
    theatreSnapshot: TheatreSnapshotSchemaFields;
    /** Written by every general-admission booking so concurrent ones run in turn; hidden from queries. */
    bookingLock?: number;
}

/** Representation of a showing with joined theatre, screen, and movie details. */
export type PopulatedShowing = Omit<ShowingSchemaFields, "theatre" | "screen" | "movie"> & {
    theatre: TheatreSchemaFields;
    screen: TheatreScreenSchemaFields;
    movie: MovieWithGenres;
}

/** Representation of a showing with joined movie details. */
export type ShowingWithMovie = Omit<ShowingSchemaFields, "movie"> & {
    movie: MovieWithGenres;
}

/** Representation of a theatre showing with joined movie and screen details. */
export type TheatreShowingSchema = Omit<ShowingSchemaFields, "movie" | "screen"> & {
    movie: MovieWithGenres;
    screen: TheatreScreenSchemaFields;
}