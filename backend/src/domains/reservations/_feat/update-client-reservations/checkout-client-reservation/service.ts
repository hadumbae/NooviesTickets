/**
 * @fileoverview Business logic for finalizing a client's reservation checkout.
 */

import {Types} from "mongoose";
import createHttpError from "http-errors";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import type {DocumentType} from "@/shared/_types/mongoose/DocumentType";
import {ReservationModel, type ReservationSchemaFields} from "@/domains/reservations/_models/reservation";
import {
    assertReservationNotExpired,
    assertReservationOwnership
} from "@/domains/reservations/_feat/assert-reservations";
import {
    addReservationLifecycleJob,
    removeReservationLifecycleJob
} from "@/domains/reservations/_feat/reservation-queues";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import {transitionReservationStatus} from "@/domains/reservations/_feat/model-lifecycle/transition-status";

/** Parameters required to finalize a pending reservation. */
export type CheckoutClientReservationParams = {
    userID: Types.ObjectId;
    reservationID: Types.ObjectId;
};

/** The showing fields checkout reads. */
type CheckoutShowing = Pick<ShowingSchemaFields, "status" | "startTime" | "endTime">;

/**
 * Throws a {@link BookingError} if the showing can no longer be paid for.
 *
 * Unlike booking, a sold-out showing is fine here (the hold is part of why it sold out), and the
 * showing's active flag isn't checked, since the hold was already granted.
 */
function assertShowingCanCheckOut(showing: CheckoutShowing | null, now: Date): asserts showing {
    if (!showing) {
        throw new BookingError({statusCode: 404, errorCode: "ERR_SHOWING_NOT_FOUND", message: "Showing not found."});
    }

    if (showing.status === "CANCELLED") {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_SHOWING_CANCELLED",
            message: "This showing has been cancelled.",
        });
    }

    if (showing.status === "RUNNING" || showing.status === "COMPLETED" || showing.startTime <= now) {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_SHOWING_STARTED",
            message: "This showing has already started.",
        });
    }
}

/**
 * Transitions a reservation from a temporary hold (`RESERVED`) to a finalized `PAID` state.
 *
 * The checks up front give clear errors. The write itself only matches while the reservation is still
 * the user's, still `RESERVED` and not yet expired, so an expiry or cancellation that lands in between
 * is never overwritten.
 *
 * @throws {BookingError} 404 - If the reservation or its showing is not found.
 * @throws {BookingError} 403 - If the reservation isn't the user's.
 * @throws {BookingError} 409 - If the showing is cancelled or started, the hold has expired, the status
 * is not `RESERVED`, or the reservation changed during checkout.
 */
export async function checkoutClientReservation(
    {userID, reservationID}: CheckoutClientReservationParams
): Promise<DocumentType<ReservationSchemaFields>> {
    const reservation = await ReservationModel.findById(reservationID);
    if (!reservation) {
        throw new BookingError({
            statusCode: 404,
            errorCode: "ERR_RESERVATION_NOT_FOUND",
            message: "Reservation not found."
        });
    }

    assertReservationOwnership({userID, reservation});

    const now = new Date();

    const showing = await ShowingModel
        .findById(reservation.showing)
        .select("status startTime endTime")
        .lean<CheckoutShowing>();

    assertShowingCanCheckOut(showing, now);
    assertReservationNotExpired(reservation);

    if (reservation.status !== "RESERVED") {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_INVALID_RESERVATION",
            message: "Invalid reservation status.",
        });
    }

    const paid = await transitionReservationStatus({
        _id: reservation._id,
        from: "RESERVED",
        where: {user: userID, expiresAt: {$gt: now}},
        set: {status: "PAID", isPaid: true, datePaid: now},
    });

    if (!paid) {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_INVALID_RESERVATION",
            message: "The reservation changed during checkout. Refresh it and try again.",
        });
    }

    await afterReservationStatusChange(paid);

    try {
        await removeReservationLifecycleJob({_id: paid._id, job: "payment_expiry"});
        await addReservationLifecycleJob({_id: paid._id, job: "showing_running", time: showing.startTime});
        await addReservationLifecycleJob({_id: paid._id, job: "showing_completed", time: showing.endTime});
    } catch (error: unknown) {
        if (error instanceof Error) console.error("Reservation Lifecycle Queue Error: ", error.message ?? "UNKNOWN");
        throw createHttpError(500, "Checked Out Reservation, Failed To Update Lifecycle Queue");
    }

    return paid;
}
