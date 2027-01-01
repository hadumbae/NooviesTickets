/**
 * @fileoverview Admin deletes of a seat map, refused while the seat is booked.
 */

import type {Types} from "mongoose";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {
    ManuallySettableSeatMapStatuses,
    throwSeatMapMissingOrBooked,
} from "@/domains/seatmaps/_feat/manage-seat-maps/adminSeatMapRules";

/**
 * Deletes a seat map that isn't booked.
 *
 * The status check is in the delete's filter, so a seat booked mid-request is never deleted.
 *
 * @throws {HttpError} 404 - If the seat map doesn't exist.
 * @throws {HttpError} 409 - If the seat is booked.
 */
export async function deleteSeatMap(_id: Types.ObjectId): Promise<void> {
    const {deletedCount} = await SeatMapModel.deleteOne({_id, status: {$in: ManuallySettableSeatMapStatuses}});
    if (deletedCount === 0) await throwSeatMapMissingOrBooked(_id, "deleted");
}
