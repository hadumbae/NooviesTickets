/**
 * @fileoverview Processor for reservation cancellation jobs, queued when a showing is cancelled.
 */

import type {ObjectIdString} from "@noovies-tickets/common";
import {
    RESERVATION_CANCELLATION_QUEUE_NAME
} from "@/domains/reservations/_feat/reservation-queues/cancellation/reservationCancellationQueue";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import {emitReservationStatusChanged} from "@/domains/reservations/_feat/socket-io";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import {transitionReservationStatus} from "@/domains/reservations/_feat/model-lifecycle/transition-status";
import {
    removeReservationLifecycleJob
} from "@/domains/reservations/_feat/reservation-queues/lifecycle/removeReservationLifecycleJob";

/** Type representing available reservation cancellation background job names. */
export type ReservationCancellationJobName = "cancellation";

/**
 * Cancels a `RESERVED` or `PAID` reservation and releases its seats.
 */
export async function processReservationCancellationJob(
    name: ReservationCancellationJobName,
    reservationId: ObjectIdString,
): Promise<void> {
    const reservation = await ReservationModel.findById(reservationId);
    if (!reservation) return;

    const {status} = reservation;
    if (name !== "cancellation" || (status !== "RESERVED" && status !== "PAID")) return;

    const cancelled = await transitionReservationStatus({
        _id: reservation._id,
        from: status,
        set: {status: "CANCELLED", dateCancelled: new Date()},
    });

    if (!cancelled) {
        console.log(`[${RESERVATION_CANCELLATION_QUEUE_NAME}] Reservation ${reservationId} changed before it could be cancelled; skipped.`);
        return;
    }

    await afterReservationStatusChange(cancelled);

    emitReservationStatusChanged({
        reservationId: cancelled._id.toString(),
        reservationSlug: cancelled.slug,
        showingId: cancelled.showing.toString(),
        status: "CANCELLED",
    });

    try {
        await removeReservationLifecycleJob({_id: cancelled._id, job: "payment_expiry"});
    } catch (error: unknown) {
        console.error(`[${RESERVATION_CANCELLATION_QUEUE_NAME}] Failed to Clear Lifecycle Job For ${cancelled._id}:`, error);
    }

    console.log(`[${RESERVATION_CANCELLATION_QUEUE_NAME}] Reservation ${reservationId} -> CANCELLED`);
}
