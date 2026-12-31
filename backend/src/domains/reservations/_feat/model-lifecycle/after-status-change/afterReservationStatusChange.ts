/**
 * @fileoverview Brings a reservation's seat maps and queue jobs in line with its status.
 */

import {Types} from "mongoose";
import type {ReservationStatus} from "@noovies-tickets/common";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {
    clearReservationLifecycleQueue
} from "@/domains/reservations/_feat/reservation-queues/lifecycle/clearReservationLifecycleQueue";

/** Statuses whose seats go back on sale. */
const RELEASE_SEAT_STATUSES: ReservationStatus[] = ["CANCELLED", "REFUNDED", "EXPIRED", "INVALID"];

/** Statuses that need no further lifecycle jobs. */
const CLEAR_QUEUE_STATUSES: ReservationStatus[] = ["COMPLETED", "CANCELLED", "REFUNDED", "EXPIRED", "INVALID"];

/** The reservation fields {@link afterReservationStatusChange} reads. */
export type ReservationStatusChange = {
    _id: Types.ObjectId;
    status: ReservationStatus;
};

/**
 * Updates the reservation's seat maps and lifecycle queue to match its new status.
 *
 * Call it from every service that changes a reservation's status, after the change is saved.
 */
export async function afterReservationStatusChange({_id, status}: ReservationStatusChange): Promise<void> {
    if (status === "PAID") {
        await SeatMapModel.updateMany({reservation: _id, status: "RESERVED"}, {status: "SOLD"});
    }

    if (RELEASE_SEAT_STATUSES.includes(status)) {
        await SeatMapModel.updateMany({reservation: _id}, {status: "AVAILABLE", reservation: null});
    }

    if (CLEAR_QUEUE_STATUSES.includes(status)) {
        await clearReservationLifecycleQueue(_id);
    }
}
