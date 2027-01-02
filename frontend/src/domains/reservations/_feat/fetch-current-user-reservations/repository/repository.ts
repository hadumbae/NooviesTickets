/**
 * @fileoverview Repository for retrieving paginated reservation history for the current client.
 */

import {FetchRequestReturns} from "@/shared/_types/request/FetchRequestReturns.ts";
import {handleFetchOperation} from "@/shared/_feat/use-fetch-api/handleFetchOperation.ts";
import {PaginatedItems} from "@/shared/_types";
import {PopulatedReservation} from "@/domains/reservations/_schema";
import {buildURL} from "@/shared/_feat/fetch-api";
import {
    FetchClientReservationsBaseURL
} from "@/domains/reservations/_feat//fetch-current-user-reservations/repository/baseURL";
import {
    GetFetchUserReservationBySlugConfig,
    GetFetchUserReservationsConfig
} from "@/domains/reservations/_feat/fetch-current-user-reservations/repository/repository.types.ts";

/**
 * Fetches a paginated collection of reservations belonging to the authenticated user.
 */
export const getFetchUserReservations = async (
    {page, perPage, queries}: GetFetchUserReservationsConfig = {page: 1, perPage: 20}
): Promise<FetchRequestReturns<PaginatedItems<PopulatedReservation>>> => {
    const url = buildURL({
        baseURL: FetchClientReservationsBaseURL,
        path: "/user/paginated",
        queries: {page, perPage, ...queries},
    });

    return handleFetchOperation({method: "GET", url});
};

/**
 * Fetches one of the authenticated user's own reservations by slug.
 * The backend returns a 404 for a reservation that belongs to someone else.
 */
export const getFetchUserReservationBySlug = async <TReturns = unknown>(
    {slug, config}: GetFetchUserReservationBySlugConfig
): Promise<FetchRequestReturns<TReturns>> => {
    const url = buildURL({
        baseURL: FetchClientReservationsBaseURL,
        path: `/user/slug/${slug}`,
        queries: config,
    });

    return handleFetchOperation({method: "GET", url});
};
