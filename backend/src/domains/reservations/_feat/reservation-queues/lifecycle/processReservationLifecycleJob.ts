/**
 * @fileoverview Processor for reservation lifecycle jobs: payment expiry, showing start and showing end.
 */

import type {ObjectIdString, ReservationStatus} from "@noovies-tickets/common";
import type {FilterQuery} from "mongoose";
import {RESERVATION_LIFECYCLE_QUEUE_NAME} from "@/domains/reservations/_feat/reservation-queues/lifecycle/reservationLifecycleQueue";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import type {ReservationSchemaFields} from "@/domains/reservations/_models/reservation/Reservation.types";
import type {DocumentType} from "@/shared/_types/mongoose/DocumentType";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import {emitReservationStatusChanged} from "@/domains/reservations/_feat/socket-io";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import {transitionReservationStatus} from "@/domains/reservations/_feat/model-lifecycle/transition-status";

/** Type representing available reservation lifecycle background job names. */
export type ReservationLifecycleJobName = "payment_expiry" | "showing_running" | "showing_completed";

/** The date field recorded for each status a lifecycle job can move a reservation to. */
const DATE_FIELDS = {
    EXPIRED: "dateExpired",
    RUNNING: "dateRunning",
    COMPLETED: "dateCompleted",
} as const satisfies Partial<Record<ReservationStatus, keyof ReservationSchemaFields>>;

type LifecycleTarget = keyof typeof DATE_FIELDS;

/**
 * Moves the reservation from the status this job read to `to`, then updates its seats, queue and clients.
 */
async function moveReservation(
    reservation: DocumentType<ReservationSchemaFields>,
    to: LifecycleTarget,
    where?: FilterQuery<ReservationSchemaFields>,
): Promise<void> {
    const updated = await transitionReservationStatus({
        _id: reservation._id,
        from: reservation.status,
        where,
        set: {status: to, [DATE_FIELDS[to]]: new Date()},
    });

    if (!updated) {
        console.log(`[${RESERVATION_LIFECYCLE_QUEUE_NAME}] Reservation ${reservation._id} changed before it could move to ${to}; skipped.`);
        return;
    }

    await afterReservationStatusChange(updated);

    emitReservationStatusChanged({
        reservationId: updated._id.toString(),
        reservationSlug: updated.slug,
        showingId: updated.showing.toString(),
        status: to,
    });

    console.log(`[${RESERVATION_LIFECYCLE_QUEUE_NAME}] Reservation ${updated._id} -> ${to}`);
}

/**
 * Handles one lifecycle job for a reservation.
 *
 * Missing reservations or showings, and reservations in any other status, are left alone.
 */
export async function processReservationLifecycleJob(
    name: ReservationLifecycleJobName,
    reservationId: ObjectIdString,
    now: number = Date.now(),
): Promise<void> {
    const reservation = await ReservationModel.findById(reservationId);
    if (!reservation) return;

    const showing = await ShowingModel.findById(reservation.showing).select("startTime").lean();
    if (!showing) return;

    const {status, expiresAt} = reservation;

    if (name === "payment_expiry" && status === "RESERVED") {
        const isDue = now >= expiresAt.getTime() || now >= showing.startTime.getTime();
        if (isDue) await moveReservation(reservation, "EXPIRED", {expiresAt});
        return;
    }

    if (name === "showing_running") {
        if (status === "RESERVED") await moveReservation(reservation, "EXPIRED");
        if (status === "PAID") await moveReservation(reservation, "RUNNING");
        return;
    }

    if (name === "showing_completed" && status === "RUNNING") {
        await moveReservation(reservation, "COMPLETED");
    }
}
