/**
 * @fileoverview Hook for fetching one of the authenticated user's own reservations by slug.
 */

import {useQuery, UseQueryResult} from "@tanstack/react-query";
import {HttpResponseError} from "@noovies-tickets/common";
import {useQueryOptionsDefaults} from "@/shared/_feat/handle-query/useQueryOptionsDefaults.ts";
import {SlugQueryConfig} from "@/shared/_types";
import {buildQueryFn} from "@/shared/_feat/validate-fetch-data";
import {
    getFetchUserReservationBySlug
} from "@/domains/reservations/_feat/fetch-current-user-reservations/repository/repository.ts";
import {
    CurrentUserReservationQueryKeys
} from "@/domains/reservations/_feat/fetch-current-user-reservations/keys/CurrentUserReservationQueryKeys.ts";

/**
 * Fetches one of the authenticated user's own reservations by slug; anyone else's is a 404.
 *
 * Keyed under {@link CurrentUserReservationQueryKeys}, so checkout and cancellation refresh it along with the
 * user's reservation list.
 */
export function useFetchReservationBySlugForCurrentUser<TData = unknown>(
    {slug, options, config, schema}: SlugQueryConfig<TData>
): UseQueryResult<TData, HttpResponseError> {
    const fetchReservation = buildQueryFn<TData>({
        action: () => getFetchUserReservationBySlug({slug, config}),
        schema,
    });

    return useQuery({
        queryKey: CurrentUserReservationQueryKeys.slug({slug, ...config}),
        queryFn: fetchReservation,
        ...useQueryOptionsDefaults(options),
    });
}
