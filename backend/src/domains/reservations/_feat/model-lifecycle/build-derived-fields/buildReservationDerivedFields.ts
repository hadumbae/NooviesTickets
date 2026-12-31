/**
 * @fileoverview Builds the reservation fields that are worked out from other models.
 */

import {Types} from "mongoose";
import {generateSlug, type ReservationType} from "@noovies-tickets/common";
import {createReservedShowingSnapshot} from "@/domains/reservations/_feat/model-lifecycle/create-reserved-showing-snapshot/service";
import type {ReservedShowingSnapshotSchemaFields} from "@/domains/reservations/_models/showing-snapshot";

/** Input for {@link buildReservationDerivedFields}. */
export type BuildReservationDerivedFieldsParams = {
    showing: Types.ObjectId;
    reservationType: ReservationType;
    ticketCount: number;
    pricePaid: number;
    selectedSeating?: Types.ObjectId[] | null;
};

/** Fields a new reservation takes from its showing, movie, screen and seats. */
export type ReservationDerivedFields = {
    snapshot: ReservedShowingSnapshotSchemaFields;
    slug: string;
};

/**
 * Builds the showing snapshot and slug for a new reservation.
 *
 * Called by the booking service before saving, so the reservation's own hooks don't need to read other models.
 */
export async function buildReservationDerivedFields(
    {showing, reservationType, ticketCount, pricePaid, selectedSeating}: BuildReservationDerivedFieldsParams,
): Promise<ReservationDerivedFields> {
    const snapshot = await createReservedShowingSnapshot({
        showingID: showing,
        reservationType,
        ticketCount,
        pricePaid,
        selectedSeating,
    });

    return {snapshot, slug: generateSlug(snapshot.movie.title)};
}
