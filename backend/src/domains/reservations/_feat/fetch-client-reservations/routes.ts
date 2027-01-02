/**
 * @file API route definitions for client-side reservation queries.
 * @filename routes.ts
 */

import {Router} from "express";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {
    fetchReservationBySlugForUser,
    fetchReservationsForUser,
} from "@/domains/reservations/_feat/fetch-client-reservations/controller";
import {parseQueryFilters, parseQuerySorts} from "@/shared/_feat";
import {
    CurrentUserReservationQueryFilterSchema,
    CurrentUserReservationQuerySortSchema,
} from "@/domains/reservations/_feat/fetch-client-reservations/current-user-reservations";
import {ClientReservationsRouteConfigSchema} from "@/domains/reservations/_feat/fetch-client-reservations/schemas";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";
import {SlugRouteConfigSchema} from "@/shared/_schema/route-config";

const router = Router();

/**
 * GET `/user/paginated`
 *
 * Returns a page of the authenticated user's own reservations, with optional filters and sorts.
 */
router.get(
    "/user/paginated",
    [
        isAuth,
        validateRequestConfig({schema: ClientReservationsRouteConfigSchema}),
        parseQueryFilters({schema: CurrentUserReservationQueryFilterSchema}),
        parseQuerySorts({schema: CurrentUserReservationQuerySortSchema}),
    ],
    asyncHandler(fetchReservationsForUser),
);

/**
 * GET `/user/slug/:slug`
 *
 * Returns one of the authenticated user's own reservations by slug, or a 404 if it isn't theirs.
 * Takes the same `populate` and `virtuals` query options as the admin slug route.
 */
router.get(
    "/user/slug/:slug",
    [isAuth, validateRequestConfig({schema: SlugRouteConfigSchema})],
    asyncHandler(fetchReservationBySlugForUser),
);

export {
    router as ReservationClientFetchRoutes,
};
