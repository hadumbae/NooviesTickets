/**
 * @fileoverview Controller for fetching paginated reservations for the authenticated user.
 */

import type {Request, Response} from "express";
import {fetchRequestUserId} from "@/shared/_utils/request/fetchRequestUserId";
import {fetchRequestOptions} from "@/shared/_feat/fetch-request-options/utils";
import type {SlugRouteConfig} from "@/shared/_schema/route-config";
import type {ClientReservationsRouteConfig} from "@/domains/reservations/_feat/fetch-client-reservations/schemas";
import {
    fetchUserReservationBySlug
} from "@/domains/reservations/_feat/fetch-client-reservations/current-user-reservations/fetchUserReservationBySlug";
import {
    type CurrentUserReservationQueryFilters,
    type CurrentUserReservationQuerySorts,
    fetchPaginatedUserReservations,
} from "@/domains/reservations/_feat/fetch-client-reservations/current-user-reservations";

/** Controller that retrieves and returns a paginated list of reservations for the currently authenticated user. */
export async function fetchReservationsForUser(req: Request, res: Response): Promise<Response> {
    const userID = fetchRequestUserId(req);
    const pagination = req.parsedConfig as ClientReservationsRouteConfig;

    const filters = req.queryFilters as CurrentUserReservationQueryFilters;
    const sorts = req.querySorts as CurrentUserReservationQuerySorts;

    const {totalItems, items} = await fetchPaginatedUserReservations({
        userID,
        pagination,
        filters,
        sorts,
    });

    return res.status(200).json({
        message: "Paginated reservations for authenticated user.",
        totalItems,
        items,
    });
}

/** Controller that returns one of the authenticated user's own reservations by slug, or a 404. */
export async function fetchReservationBySlugForUser(req: Request, res: Response): Promise<Response> {
    const userID = fetchRequestUserId(req);
    const {slug} = req.parsedConfig as SlugRouteConfig;
    const options = fetchRequestOptions(req);

    const reservation = await fetchUserReservationBySlug({
        userID,
        slug,
        options,
    });

    return res.status(200).json(reservation);
}
