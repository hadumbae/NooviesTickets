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
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {transitionReservationStatus} from "@/domains/reservations/_feat/model-lifecycle/transition-status";

/** Identifiers required to securely scope a cancellation request. */
export type CancelClientReservationParams = {
    userID: Types.ObjectId;
    reservationID: Types.ObjectId;
};

/**
 * Cancels the user's own reservation and releases its seats.
 *
 * @throws {BookingError} 404 - If the reservation is not found.
 * @throws {BookingError} 403 - If the reservation isn't the user's.
 * @throws {BookingError} 409 - If the reservation changed while being cancelled.
 */
export async function cancelClientReservation(
    {userID, reservationID}: CancelClientReservationParams
): Promise<DocumentType<ReservationSchemaFields>> {
    const reservation = await assertReservationExists(reservationID);
    assertReservationOwnership({userID, reservation});

    if (reservation.status !== "RESERVED" && reservation.status !== "PAID") return reservation;

    const cancelled = await transitionReservationStatus({
        _id: reservation._id,
        from: ["RESERVED", "PAID"],
        where: {user: userID},
        set: {status: "CANCELLED", dateCancelled: new Date()},
    });

    if (!cancelled) {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_INVALID_RESERVATION",
            message: "The reservation changed while being cancelled. Refresh it and try again.",
        });
    }

    await afterReservationStatusChange(cancelled);

    return cancelled;
}
