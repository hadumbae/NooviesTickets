/**
 * @fileoverview Mongoose middleware for the TheatreSeat schema: slug lifecycle
 * and reference checks.
 */

import type {HydratedDocument} from "mongoose";
import {generateSlug, ValidationError} from "@noovies-tickets/common";
import {TheatreSeatSchema} from "./TheatreSeat.schema.js";
import type {TheatreSeatSchemaFields} from "@/domains/theatre-seats/_models/TheatreSeat.types";

/**
 * Builds the readable part of a seat's slug.
 */
export function buildTheatreSeatSlugText(
    {layoutType, row, seatNumber, x}: Pick<TheatreSeatSchemaFields, "layoutType" | "row" | "seatNumber" | "x">
): string {
    return layoutType === "SEAT"
        ? `${row} ${seatNumber}`
        : `${layoutType} ${row} ${x}`;
}

/**
 * Pre-validation hook: slug.
 *
 * Regenerates the slug when a field it is built from changes, including on create.
 */
TheatreSeatSchema.pre(
    "validate",
    {document: true, query: false},
    function (this: HydratedDocument<TheatreSeatSchemaFields>, next: () => void): void {
        if (!this.slug || this.isModified(["layoutType", "row", "seatNumber", "x"])) {
            this.slug = generateSlug(buildTheatreSeatSlugText(this));
        }

        next();
    },
);

/**
 * Pre-validation hook: references.
 *
 * When the theatre or screen is set or changed, checks that the screen exists and
 * belongs to that theatre. A screen can only be created for an existing theatre,
 * so this also confirms the theatre exists. Throws a 422 `ValidationError` with
 * field errors, which the API returns as is.
 */
TheatreSeatSchema.pre(
    "validate",
    {document: true, query: false},
    async function (this: HydratedDocument<TheatreSeatSchemaFields>): Promise<void> {
        if (!this.isModified(["theatre", "screen"])) return;
        if (!this.theatre || !this.screen) return; // `required` reports these.

        // Looked up by name, not imported: TheatreScreen's hooks import this model.
        const screen = await this.model("TheatreScreen")
            .findById(this.screen)
            .select("theatre")
            .lean<{ theatre: unknown } | null>();

        const message = !screen
            ? "Screen not found."
            : String(screen.theatre) !== String(this.theatre)
                ? "Screen does not belong to this theatre."
                : null;

        if (!message) return;

        throw new ValidationError({
            errorCode: "ERR_REQUEST_VALIDATION",
            statusCode: 422,
            message: "Invalid theatre or screen for this seat.",
            errors: [{code: "custom", path: ["screen"], message}],
        });
    },
);
