/**
 * @fileoverview Type definitions for the user reservations repository.
 */

import {CurrentUserReservationsQueryOptions} from "@/domains/reservations/_feat/fetch-current-user-reservations/schema";
import {PaginationOptions, SlugString} from "@noovies-tickets/common";
import {RequestOptions} from "@/shared/_types/request/RequestOptions.ts";

/** Configuration for fetching user reservations including pagination and query filters. */
export type GetFetchUserReservationsConfig = PaginationOptions & {
    queries?: CurrentUserReservationsQueryOptions;
};

/** Configuration for fetching one of the user's reservations by slug, with populate and virtuals options. */
export type GetFetchUserReservationBySlugConfig = {
    slug: SlugString;
    config?: Pick<RequestOptions, "populate" | "virtuals">;
};
