/**
 * @fileoverview Fetches one of the authenticated user's own reservations by its slug.
 */

import type {Types} from "mongoose";
import createHttpError from "http-errors";
import {ReservationModel} from "@/domains/reservations/_models/reservation";
import {ReservationPopulatePaths} from "@/domains/reservations/_feat/query-population";
import populateQuery from "@/shared/_utils/mongoose/populateQuery";
import type {RequestOptions} from "@/shared/_feat/fetch-request-options/schemas/RequestOptionsSchema";

export type FetchUserReservationBySlugParams = {
    userID: Types.ObjectId;
    slug: string;
    options?: Pick<RequestOptions, "populate" | "virtuals">;
};

/**
 * Returns the reservation with this slug if it belongs to the user.
 *
 * Someone else's reservation gets the same 404 as a missing one, so the response doesn't reveal that it exists.
 *
 * @throws {HttpError} 404 - If no reservation with this slug belongs to the user.
 */
export async function fetchUserReservationBySlug(
    {userID, slug, options}: FetchUserReservationBySlugParams,
): Promise<unknown> {
    const reservation = await populateQuery({
        query: ReservationModel.findOne({slug, user: userID}),
        config: {...options, populatePaths: ReservationPopulatePaths},
    });

    if (!reservation) {
        throw createHttpError(404, "Reservation not found.");
    }

    return reservation;
}
