/**
 * @fileoverview Business logic for a client-initiated reservation cancellation.
 */

import {Types} from "mongoose";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import {
    assertReservationExists,
    assertReservationOwnership
} from "@/domains/reservations/_feat/assert-reservations";
import type {DocumentType} from "@/shared/_types/mongoose/DocumentType";
import type {ReservationSchemaFields} from "@/domains/reservations/_models/reservation";

/** Identifiers required to securely scope a cancellation request. */
export type CancelClientReservationParams = {
    userID: Types.ObjectId;
    reservationID: Types.ObjectId;
};

/**
 * Orchestrates the cancellation of a reservation and release of inventory.
 */
export async function cancelClientReservation(
    {userID, reservationID}: CancelClientReservationParams
): Promise<DocumentType<ReservationSchemaFields>> {
    const reservation = await assertReservationExists(reservationID);
    assertReservationOwnership({userID, reservation});

    const {status: resStatus} = reservation;

    if (resStatus === "CANCELLED") return reservation;

    if (resStatus === "RESERVED" || resStatus === "PAID") {
        reservation.status = "CANCELLED";
        reservation.dateCancelled = new Date();

        await reservation.save();
        await afterReservationStatusChange(reservation);
    }

    return reservation;
}
