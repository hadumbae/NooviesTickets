/**
 * @fileoverview Moves a reservation to a new status in one guarded write.
 */

import type {FilterQuery, Types, UpdateQuery} from "mongoose";
import type {ReservationStatus} from "@noovies-tickets/common";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import type {ReservationSchemaFields} from "@/domains/reservations/_models/reservation/Reservation.types";
import type {DocumentType} from "@/shared/_types/mongoose/DocumentType";

/** The reservation to move, the statuses it may move from, and what to set. */
export type ReservationTransition = {
    _id: Types.ObjectId;
    /** The reservation is only moved while its status is still one of these. */
    from: ReservationStatus | ReservationStatus[];
    /** Other conditions that must still hold at the moment of the write, e.g. its owner or expiry. */
    where?: FilterQuery<ReservationSchemaFields>;
    /** The new status and the fields that go with it, such as its date. */
    set: UpdateQuery<ReservationSchemaFields> & {status: ReservationStatus};
};

/**
 * Changes a reservation's status only if it is still in an expected status, in a single write.
 *
 * @returns The updated reservation, or `null` if it no longer matched (its status or `where` changed,
 * or it doesn't exist). A `null` means someone else moved it first: refuse, or do nothing.
 */
export function transitionReservationStatus(
    {_id, from, where, set}: ReservationTransition
): Promise<DocumentType<ReservationSchemaFields> | null> {
    const status = Array.isArray(from) ? {$in: from} : from;

    return ReservationModel.findOneAndUpdate(
        {...where, _id, status},
        set,
        {new: true, runValidators: true},
    );
}
