/**
 * @fileoverview Mongoose middleware for the TheatreSeat schema: slug lifecycle
 * and reference checks.
 */

import type {HydratedDocument} from "mongoose";
import {generateSlug, ValidationError} from "@noovies-tickets/common";
import {TheatreSeatSchema} from "./TheatreSeat.schema.js";
import type {TheatreSeatSchemaFields} from "@/domains/theatre-seats/_models/TheatreSeat.types";
import type {TheatreScreenSchemaFields} from "@/domains/theatre-screens/_models/theatre-screen/TheatreScreen.types";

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
 *
 * Kept apart from the async reference check below on purpose: synchronous and
 * async hooks stay in separate handlers.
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
 * Pre-validation hook: references and screen capacity.
 *
 * When the theatre or screen is set or changed, checks that the screen exists and
 * belongs to that theatre. A screen can only be created for an existing theatre,
 * so this also confirms the theatre exists.
 *
 * When a SEAT is added to a screen (created, moved to another screen, or turned
 * from an aisle or stair into a seat), checks the screen has room: its `capacity`
 * is the most SEAT entries it can hold. Aisles and stairs don't count.
 *
 * Throws a 422 `ValidationError` with field errors, which the API returns as is.
 *
 * Models are looked up by name (`this.model(...)`) rather than imported: the
 * screen hooks already import the seat model, so importing the screen model here
 * would make the two load each other.
 */
TheatreSeatSchema.pre(
    "validate",
    {document: true, query: false},
    async function (this: HydratedDocument<TheatreSeatSchemaFields>): Promise<void> {
        const refsChanged = this.isModified(["theatre", "screen"]);
        const addsSeat = this.layoutType === "SEAT" && (this.isNew || this.isModified(["layoutType", "screen"]));

        if (!refsChanged && !addsSeat) return;
        if (!this.theatre || !this.screen) return;

        const screen = await this.model("TheatreScreen")
            .findById(this.screen)
            .select("theatre capacity")
            .lean<Pick<TheatreScreenSchemaFields, "theatre" | "capacity"> | null>();

        const fail = (message: string): never => {
            throw new ValidationError({
                errorCode: "ERR_REQUEST_VALIDATION",
                statusCode: 422,
                message: "Invalid screen for this seat.",
                errors: [{code: "custom", path: ["screen"], message}],
            });
        };

        if (!screen) fail("Screen not found.");
        if (String(screen!.theatre) !== String(this.theatre)) fail("Screen does not belong to this theatre.");

        if (addsSeat) {
            const seatCount = await this.model("TheatreSeat").countDocuments({
                screen: this.screen,
                layoutType: "SEAT",
                _id: {$ne: this._id},
            });

            if (seatCount >= screen!.capacity) {
                fail(`This screen is full: it has ${seatCount} of ${screen!.capacity} seats. Raise its capacity first.`);
            }
        }
    },
);
