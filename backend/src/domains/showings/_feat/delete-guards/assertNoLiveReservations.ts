/**
 * @fileoverview Refuses deletes that would remove showings people still hold tickets for.
 *
 * A reservation keeps a full snapshot of its showing and seats, so finished
 * reservations (completed, cancelled, refunded, expired) survive their showing
 * being deleted. Live ones don't: the customer would be left with a ticket for a
 * showing that no longer exists, with no cancellation or refund. Those showings
 * must be cancelled (`cancelShowing`) instead, which cancels their reservations.
 *
 * Models are looked up by name: theatre, screen and showing hooks all call this,
 * and importing the models here would make them load each other.
 */

import mongoose, {type FilterQuery, type Types} from "mongoose";
import createHttpError from "http-errors";
import type {ReservationStatus} from "@noovies-tickets/common";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";

/** Reservations that still entitle someone to attend: unpaid holds, paid, and in progress. */
export const LiveReservationStatuses: ReservationStatus[] = ["RESERVED", "PAID", "RUNNING"];

type GuardConfig = {
    /** Matches the showings the delete would remove, soft-deleted ones included. */
    showingFilter: FilterQuery<ShowingSchemaFields>;
    /** What is being deleted, for the error message, e.g. "This theatre". */
    subject: string;
};

/**
 * Throws a 409 if any showing matching the filter has live reservations.
 *
 * @returns The ids of the matching showings, so callers can clean up after them.
 */
export async function assertNoLiveReservations(
    {showingFilter, subject}: GuardConfig
): Promise<Types.ObjectId[]> {
    const showingIDs: Types.ObjectId[] = await mongoose.model("Showing").find(showingFilter).distinct("_id");
    if (showingIDs.length === 0) return showingIDs;

    const liveCount = await mongoose.model("Reservation").countDocuments({
        showing: {$in: showingIDs},
        status: {$in: LiveReservationStatuses},
    });

    if (liveCount > 0) {
        throw createHttpError(
            409,
            `${subject} has ${liveCount} active reservation(s). Cancel the showing(s) instead of deleting.`,
        );
    }

    return showingIDs;
}
