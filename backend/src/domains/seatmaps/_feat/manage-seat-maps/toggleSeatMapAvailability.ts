/**
 * @fileoverview Switches a seat map between available and unavailable.
 */

import {Types} from "mongoose";
import type {SeatMapSchemaFields} from "@/domains/seatmaps/_models/seat-map/SeatMap.types";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {SeatMapPopulationPaths} from "@/domains/seatmaps/_feat/query-population";
import {
    ManuallySettableSeatMapStatuses,
    throwSeatMapMissingOrBooked,
} from "@/domains/seatmaps/_feat/manage-seat-maps/adminSeatMapRules";

type ToggleConfig = {
    _id: Types.ObjectId;
}

/**
 * Flips a seat map between `AVAILABLE` and `UNAVAILABLE` and returns it populated.
 *
 * The check and the flip are one write, so a seat booked in between is never switched off.
 *
 * @throws {HttpError} 404 - If the seat map doesn't exist.
 * @throws {HttpError} 409 - If the seat is booked.
 */
export async function toggleSeatMapAvailability({_id}: ToggleConfig): Promise<SeatMapSchemaFields> {
    const updated = await SeatMapModel
        .findOneAndUpdate(
            {_id, status: {$in: ManuallySettableSeatMapStatuses}},
            [{$set: {status: {$cond: [{$eq: ["$status", "AVAILABLE"]}, "UNAVAILABLE", "AVAILABLE"]}}}],
            {new: true},
        )
        .populate(SeatMapPopulationPaths);

    return updated ?? throwSeatMapMissingOrBooked(_id, "switched off");
}
