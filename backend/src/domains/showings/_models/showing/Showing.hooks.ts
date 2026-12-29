/**
 * @fileoverview Mongoose middleware for the Showing model lifecycle to handle data synchronization and soft-delete filtering.
 */

import {ShowingSchema} from "./Showing.schema.js";
import {type HydratedDocument, type Query, type Types} from "mongoose";
import type {ShowingSchemaFields} from "./Showing.types.js";
import {fetchRequiredModelDocument} from "@/shared/_utils/mongoose/fetchRequiredModelDocument";
import {TheatreModel} from "@/domains/theatres/_models/theatre";
import type {TheatreScreenSchemaFields} from "@/domains/theatre-screens/_models/theatre-screen";
import {ShowingVirtualPopulationPaths} from "@/domains/showings/_feat/query-population";
import {createShowingSeatMap} from "@/domains/seatmaps/_feat/manage-showing-seat-maps";
import {ShowingSeatMapVirtualPipelines} from "@/domains/showings/_feat/query-population/ShowingSeatMapVirtualPipelines";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import type {MovieSchemaFields} from "@/domains/movies/_models/movie";
import {MovieModel} from "@/domains/movies/_models/movie";
import type {DocumentType} from "@/shared/_types/mongoose/DocumentType";
import {generateSlug} from "@noovies-tickets/common";
import {addShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/addShowingExpiryJob";
import {removeShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob";
import createHttpError from "http-errors";
import {setReservationRunningJob} from "@/domains/reservations/_feat/showing-lifecycle/setReservationRunningJob";
import {setReservationCompletedJob} from "@/domains/reservations/_feat/showing-lifecycle/setReservationCompletedJob";
import {assertNoLiveReservations} from "@/domains/showings/_feat/delete-guards/assertNoLiveReservations";

ShowingSchema.pre("validate", {document: true}, async function () {
    if (this.isModified("theatre")) {
        const theatre = await fetchRequiredModelDocument({
            model: TheatreModel,
            _id: this.theatre,
            notFoundMessage: "Theatre Not Found.",
        });

        this.location = theatre.location;
    }

    let movie: DocumentType<MovieSchemaFields> | undefined;

    if (this.isModified("movie")) {
        movie = await fetchRequiredModelDocument({
            model: MovieModel,
            _id: this.movie,
            notFoundMessage: "Movie Not Found.",
        });

        this.slug = generateSlug(movie.title);
    }
});

ShowingSchema.pre("save", {document: true}, function () {
    (this as any)._wasNew = this.isNew;
});

ShowingSchema.post("save", {document: true}, async function (doc: HydratedDocument<ShowingSchemaFields>) {
    if (!doc._id) {
        return;
    }

    if ((doc as any)._wasNew) {
        await createShowingSeatMap({showingID: doc._id});

        await addShowingExpiryJob({_id: doc._id, job: "start", time: doc.startTime});
        await addShowingExpiryJob({_id: doc._id, job: "complete", time: doc.endTime});

        return;
    }

    try {
        if (doc.isModified("startTime") && doc.status !== "CANCELLED" && doc.status !== "COMPLETED") {
            await removeShowingExpiryJob({_id: doc._id, job: "start"});
            await addShowingExpiryJob({_id: doc._id, job: "start", time: doc.startTime});

            await setReservationRunningJob({_id: doc._id, time: doc.startTime});
        }

        if (doc.isModified("endTime") && doc.status !== "CANCELLED" && doc.status !== "COMPLETED") {
            await removeShowingExpiryJob({_id: doc._id, job: "complete"});
            await addShowingExpiryJob({_id: doc._id, job: "complete", time: doc.endTime});

            await setReservationCompletedJob({_id: doc._id, time: doc.endTime});
        }
    } catch (error) {
        throw createHttpError(500, "Showing Updated, But Failed To Update Queue");
    }
});

ShowingSchema.pre(
    ["find", "findOne", "findOneAndUpdate"],
    {document: false, query: true},
    function (this: Query<any, TheatreScreenSchemaFields>, next: () => void) {
        if (!this.getOptions().getSoftDeleted) {
            this.where({isDeleted: false, deletedAt: null});
        }

        const leanOption = this._mongooseOptions.lean;
        const hasVirtuals = (typeof leanOption === "object" && leanOption.virtuals === true) || leanOption === true;

        if (hasVirtuals) {
            this.populate(ShowingVirtualPopulationPaths);
        }

        next();
    },
);

ShowingSchema.pre("aggregate", async function () {
    const {virtuals} = this.options as { virtuals: boolean };
    if (virtuals) this.pipeline().push(...ShowingSeatMapVirtualPipelines);
});

/**
 * Removes what belongs only to deleted showings: their seat maps and their
 * start/complete queue jobs. Reservations keep their own snapshot of the seats.
 */
async function cleanUpDeletedShowings(showingIDs: Types.ObjectId[]): Promise<void> {
    if (showingIDs.length === 0) return;

    await SeatMapModel.deleteMany({showing: {$in: showingIDs}});

    try {
        await Promise.all(showingIDs.flatMap((_id) => [
            removeShowingExpiryJob({_id, job: "start"}),
            removeShowingExpiryJob({_id, job: "complete"}),
        ]));
    } catch (error) {
        throw createHttpError(500, "Showing Removed, But Failed To Clear Queue");
    }
}

/**
 * Document delete: refuses if the showing has live reservations (409), then cleans up.
 */
ShowingSchema.pre(
    "deleteOne",
    {document: true, query: false},
    async function (this: HydratedDocument<ShowingSchemaFields>) {
        await assertNoLiveReservations({showingFilter: {_id: this._id}, subject: "This showing"});
    },
);

ShowingSchema.post(
    "deleteOne",
    {document: true, query: false},
    async function (doc: HydratedDocument<ShowingSchemaFields>) {
        if (!doc._id) return;
        await cleanUpDeletedShowings([doc._id]);
    },
);

/**
 * Query deletes, with any filter (theatre and screen cascades delete by
 * `theatre` or `screen`): the matching showings are read first and checked for
 * live reservations. Afterwards, the ones actually gone are cleaned up.
 */
ShowingSchema.pre(
    ["deleteOne", "deleteMany"],
    {document: false, query: true},
    async function (this: Query<any, ShowingSchemaFields>) {
        const candidateShowingIDs = await assertNoLiveReservations({
            showingFilter: this.getFilter(),
            subject: "This delete",
        });

        this.setOptions({candidateShowingIDs} as any);
    },
);

ShowingSchema.post(
    ["deleteOne", "deleteMany"],
    {document: false, query: true},
    async function (this: Query<any, ShowingSchemaFields>) {
        const candidates = ((this.getOptions() as any).candidateShowingIDs ?? []) as Types.ObjectId[];
        if (candidates.length === 0) return;

        // `deleteOne` removes only one match, so clean up only what is gone.
        const remaining = await this.model.find({_id: {$in: candidates}}).distinct("_id");
        const remainingSet = new Set(remaining.map(String));

        await cleanUpDeletedShowings(candidates.filter((_id) => !remainingSet.has(String(_id))));
    },
);
