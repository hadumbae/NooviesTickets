/**
 * @fileoverview Mongoose middleware for the Theatre entity.
 * Implements automated slug management, conditional population for optimized performance,
 * and strict cascading deletion to maintain database referential integrity.
 */

import {TheatreSchema} from "./Theatre.schema";
import type {HydratedDocument, Query} from "mongoose";
import {TheatreScreenModel} from "@/domains/theatre-screens/_models/theatre-screen";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import type {TheatreSchemaFields} from "./Theatre.types";
import {generateSlug} from "@noovies-tickets/common";
import {TheatreSeatModel} from "@/domains/theatre-seats/_models";
import {assertNoLiveReservations} from "@/domains/showings/_feat/delete-guards/assertNoLiveReservations";

/**
 * Pre-validation Hook: Slug Synchronization
 */
TheatreSchema.pre(
    "validate",
    {document: true, query: false},
    function (this: HydratedDocument<TheatreSchemaFields>, next: () => void): void {
        if (this.isModified("name")) {
            this.slug = generateSlug(this.name);
        }
        next();
    },
);

/**
 * Pre-query Hook: Conditional Virtual Population
 */
TheatreSchema.pre(
    ["find", "findOne", "findOneAndUpdate"],
    {query: true, document: false},
    function (this: Query<any, TheatreSchemaFields>, next: () => void): void {
        const options = this.mongooseOptions();
        const hasVirtuals =
            typeof options.lean === "object" &&
            (options.lean as any).virtuals === true;

        if (hasVirtuals) {
            this.populate([
                {path: "screenCount"},
                {path: "seatCount"},
                {path: "futureShowingCount"},
            ]);
        }
        next();
    },
);

/**
 * Cascading Deletion Logic
 */
const performCascadeCleanup = async (theatreId: any) => {
    if (!theatreId) return;

    await Promise.all([
        TheatreScreenModel.deleteMany({theatre: theatreId}),
        TheatreSeatModel.deleteMany({theatre: theatreId}),
        ShowingModel.deleteMany({theatre: theatreId}),
    ]);
};

/**
 * Pre-deletion guard: refuses (409) if any of the theatre's showings still has
 * live reservations, before anything is deleted. Query deletes are only guarded
 * when the filter has `_id`, matching the cascade below.
 */
TheatreSchema.pre(
    "deleteOne",
    {document: true, query: false},
    async function (this: HydratedDocument<TheatreSchemaFields>) {
        await assertNoLiveReservations({showingFilter: {theatre: this._id}, subject: "This theatre"});
    },
);

TheatreSchema.pre(
    ["deleteOne", "deleteMany"],
    {document: false, query: true},
    async function (this: Query<any, TheatreSchemaFields>) {
        const {_id} = this.getFilter();
        if (!_id) return;

        await assertNoLiveReservations({showingFilter: {theatre: _id}, subject: "This theatre"});
    },
);

/**
 * Post-deletion Hook: Document Level
 */
TheatreSchema.post(
    "deleteOne",
    {query: false, document: true},
    async function (this: TheatreSchemaFields) {
        await performCascadeCleanup(this._id);
    },
);

/**
 * Post-deletion Hook: Query Level
 */
TheatreSchema.post(
    ["deleteOne", "deleteMany"],
    {query: true, document: false},
    async function (this: Query<any, TheatreSchemaFields>) {
        const filter = this.getFilter();
        await performCascadeCleanup(filter._id);
    },
);