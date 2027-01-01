/**
 * @fileoverview Admin edits to a seat map, guarded against bookings in one write.
 */

import type {Types} from "mongoose";
import createHttpError from "http-errors";
import {ValidationError} from "@noovies-tickets/common";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import type {SeatMapInput} from "@/domains/seatmaps/_feat/validate-submit/SeatMapInputSchema";
import {ManuallySettableSeatMapStatuses, isManuallySettableSeatMapStatus} from "@/domains/seatmaps/_feat/manage-seat-maps/adminSeatMapRules";

type UpdateConfig = {
    _id: Types.ObjectId;
    data: SeatMapInput;
    /** Fields to remove, e.g. `{overridePrice: 1}` when the override is cleared. */
    unset?: Record<string, 1>;
};

/** Throws a 422 on one input field. */
const invalid = (path: keyof SeatMapInput, message: string): never => {
    throw new ValidationError({
        errorCode: "ERR_REQUEST_VALIDATION",
        statusCode: 422,
        message,
        errors: [{code: "custom", message, path: [path]}],
    });
};

/**
 * Updates a seat map's prices and status in a single guarded write.
 *
 * Rules, all enforced by the update's filter so that a booking made mid-edit is never overwritten:
 * - `seat` and `showing` must match the stored values; they are fixed once the seat map exists.
 * - Prices are always editable. Reservations store the price they paid, so existing bookings are unaffected.
 * - `status` may change only between {@link ManuallySettableSeatMapStatuses}, and only while the seat map is
 *   unbooked.
 * - A booked seat map accepts its current status unchanged, so a price-only edit still succeeds.
 *
 * When the filter matches nothing, the seat map is read again to report which rule failed.
 *
 * @throws {HttpError} 404 - If the seat map doesn't exist.
 * @throws {ValidationError} 422 - If the seat or showing differs, or the status isn't one an admin may set.
 * @throws {HttpError} 409 - If the seat is booked and the status would change.
 */
export async function updateSeatMap({_id, data, unset}: UpdateConfig): Promise<void> {
    const {seat, showing, status, basePrice, priceMultiplier, overridePrice} = data;

    const {matchedCount} = await SeatMapModel.updateOne(
        {
            _id,
            seat,
            showing,
            status: isManuallySettableSeatMapStatus(status)
                ? {$in: ManuallySettableSeatMapStatuses}
                : status,
        },
        {
            $set: {status, basePrice, priceMultiplier, ...(overridePrice !== undefined && {overridePrice})},
            ...(unset && Object.keys(unset).length > 0 && {$unset: unset}),
        },
        {runValidators: true},
    );

    if (matchedCount > 0) return;

    // === Handle Failed Update ====

    const current = await SeatMapModel
        .findById(_id)
        .select({seat: 1, showing: 1})
        .lean<{ seat: Types.ObjectId, showing: Types.ObjectId }>();

    if (!current) throw createHttpError(404, "Seat Map not found.");
    if (!current.seat.equals(seat)) invalid("seat", "A seat map's seat can't be changed. Create a new seat map instead.");
    if (!current.showing.equals(showing)) invalid("showing", "A seat map's showing can't be changed. Create a new seat map instead.");
    if (!isManuallySettableSeatMapStatus(status)) invalid("status", "Only AVAILABLE or UNAVAILABLE can be set.");

    throw createHttpError(409, "This seat is booked, so its status can't change until its reservation is released.");
}
