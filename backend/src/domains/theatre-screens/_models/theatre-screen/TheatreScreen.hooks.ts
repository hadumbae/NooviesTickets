/**
 * @file TheatreScreen.middleware.ts
 *
 * @summary
 * Mongoose middleware for the TheatreScreen model.
 *
 * @description
 * Responsibilities include:
 * - Automatic slug generation
 * - Conditional population of virtual fields on lean queries
 * - Cascading cleanup of dependent entities on deletion
 * - Capacity: no lower than the seats already on the screen
 */

import {TheatreScreenSchema} from "./TheatreScreen.schema";
import type {HydratedDocument, Query} from "mongoose";
import type {TheatreScreenSchemaFields} from "./TheatreScreen.types";

import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import {generateSlug, ValidationError} from "@noovies-tickets/common";
import {TheatreSeatModel} from "@/domains/theatre-seats/_models";
import {assertNoLiveReservations} from "@/domains/showings/_feat/delete-guards/assertNoLiveReservations";

/**
 * Document-level validation hook.
 *
 * @description
 * Regenerates the screen slug whenever the screen name changes.
 *
 * Kept apart from the async capacity guard below on purpose: synchronous and
 * async hooks stay in separate handlers.
 */
TheatreScreenSchema.pre(
    "validate",
    {document: true, query: false},
    function (this: HydratedDocument<TheatreScreenSchemaFields>, next: () => void): void {
        if (this.isModified("name")) {
            this.slug = generateSlug(this.name);
        }

        next();
    },
);

/**
 * Capacity guard.
 *
 * Capacity is the screen's planned seat total, and seats can't be added past it
 * (see TheatreSeat's hooks). Lowering it below the seats already there is refused.
 */
TheatreScreenSchema.pre(
    "validate",
    {document: true, query: false},
    async function (this: HydratedDocument<TheatreScreenSchemaFields>): Promise<void> {
        if (this.isNew || !this.isModified("capacity")) return;

        const seatCount = await TheatreSeatModel.countDocuments({screen: this._id, layoutType: "SEAT"});
        if (this.capacity >= seatCount) return;

        throw new ValidationError({
            errorCode: "ERR_REQUEST_VALIDATION",
            statusCode: 422,
            message: "Capacity is lower than the seats on this screen.",
            errors: [{
                code: "custom",
                path: ["capacity"],
                message: `This screen already has ${seatCount} seats; remove some before lowering capacity below that.`,
            }],
        });
    },
);

/**
 * Query middleware for auto-populating screen virtuals.
 *
 * @description
 * Automatically populates computed virtual fields only when:
 * - `lean()` is enabled
 * - `lean({ virtuals: true })` is explicitly requested
 *
 * Prevents unnecessary population overhead for standard queries.
 */
TheatreScreenSchema.pre(
    ["find", "findOne", "findOneAndUpdate"],
    {document: false, query: true},
    function (this: Query<any, TheatreScreenSchemaFields>, next: () => void) {
        const hasVirtuals =
            typeof this._mongooseOptions.lean === "object" &&
            this._mongooseOptions.lean.virtuals === true;

        if (hasVirtuals) {
            this.populate([
                {path: "seatCount"},
                {path: "futureShowingCount"},
            ]);
        }

        next();
    },
);

/**
 * Pre-deletion guard: refuses (409) if any of the screen's showings still has
 * live reservations, before anything is deleted. Query deletes are only guarded
 * when the filter has `_id`, matching the cascade below.
 */
TheatreScreenSchema.pre(
    "deleteOne",
    {document: true, query: false},
    async function (this: HydratedDocument<TheatreScreenSchemaFields>) {
        await assertNoLiveReservations({showingFilter: {screen: this._id}, subject: "This screen"});
    },
);


/**
 * Document-level delete hook.
 *
 * @description
 * Cascades deletion to all dependent entities when a single
 * screen document is deleted.
 */
TheatreScreenSchema.post(
    "deleteOne",
    {document: true, query: false},
    async function (this: HydratedDocument<TheatreScreenSchemaFields>) {
        await Promise.all([
            TheatreSeatModel.deleteMany({screen: this._id}),
            ShowingModel.deleteMany({screen: this._id}),
        ]);
    },
);

TheatreScreenSchema.pre(
    ["deleteOne", "deleteMany"],
    {document: false, query: true},
    async function (this: Query<any, TheatreScreenSchemaFields>) {
        const {_id} = this.getFilter();
        if (!_id) return;

        await assertNoLiveReservations({showingFilter: {screen: _id}, subject: "This screen"});
    },
);

/**
 * Query-level delete hook.
 *
 * @description
 * Ensures referential integrity when screens are deleted
 * via query-based operations.
 */
TheatreScreenSchema.post(
    ["deleteOne", "deleteMany"],
    {document: false, query: true},
    async function (this: Query<any, TheatreScreenSchemaFields>) {
        const {_id} = this.getFilter();
        if (!_id) return;

        await Promise.all([
            TheatreSeatModel.deleteMany({screen: _id}),
            ShowingModel.deleteMany({screen: _id}),
        ]);
    },
);
