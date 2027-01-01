/**
 * @fileoverview What admins may do to a seat map by hand.
 *
 * Booking owns the `RESERVED` and `SOLD` statuses and the `reservation` link, so admins only switch seats
 * between `AVAILABLE` and `UNAVAILABLE`, and never change or delete a seat map that is booked.
 */

import type {Types} from "mongoose";
import createHttpError from "http-errors";
import type {SeatMapStatus} from "@noovies-tickets/common";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";

/**
 * The statuses an admin may set by hand. `RESERVED` and `SOLD` are only set by booking, so a seat map in one of
 * these statuses isn't booked.
 */
export const ManuallySettableSeatMapStatuses = ["AVAILABLE", "UNAVAILABLE"] as const satisfies readonly SeatMapStatus[];

/** Whether an admin may set this status by hand. */
export function isManuallySettableSeatMapStatus(status: SeatMapStatus): status is (typeof ManuallySettableSeatMapStatuses)[number] {
    return (ManuallySettableSeatMapStatuses as readonly SeatMapStatus[]).includes(status);
}

/**
 * Throws why a guarded write matched nothing: 404 if the seat map is gone, otherwise 409 because it is booked.
 *
 * @param _id - ID of missing or booked seat map.
 * @param action - What was refused, for the message, e.g. "deleted".
 */
export async function throwSeatMapMissingOrBooked(_id: Types.ObjectId, action: string): Promise<never> {
    const exists = await SeatMapModel.exists({_id});
    if (!exists) throw createHttpError(404, "Seat Map not found.");

    throw createHttpError(409, `This seat is booked, so it can't be ${action} until its reservation is released.`);
}
