import {ReservationModel, type ReservationSchemaFields} from "@/domains/reservations/_models/reservation";
import {ReservationQueryMatchStageSchema, ReservationQuerySortStageSchema} from "@/domains/reservations/_feat/validate-query-options";
import {buildAuthCRUDQueryStageMiddleware} from "@/shared/_feat/middleware";
import {findById, findBySlug} from "@/shared/_feat/generic-crud/path-handlers";
import {buildCRUDRoutes, type CRUDRoute} from "@/shared/_feat/generic-crud/routes";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";
import {IDRouteConfigSchema, SlugRouteConfigSchema} from "@/shared/_schema/route-config";
import type {Router} from "express";
import {ReservationPopulatePaths} from "@/domains/reservations/_feat/query-population";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {aggregate} from "@/shared/_feat/generic-aggregate";

const matchSchema = ReservationQueryMatchStageSchema;
const sortSchema = ReservationQuerySortStageSchema;

/**
 * Admin-only reservation routes. Customers read their own reservations through
 * `ReservationClientFetchRoutes` (`/api/v1/feat/fetch-client-reservations`).
 *
 * There is deliberately no delete route: a reservation ends by being cancelled, refunded or
 * expiring, which also releases its seats and clears its queue jobs. Deleting it would leave its
 * seat maps booked and erase the payment history.
 */
const routes: CRUDRoute<ReservationSchemaFields>[] = [
    {
        path: `/item/:_id`,
        method: "get",
        middleware: [isAuth, isAdmin, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: findById
    },
    {
        path: `/item/:slug/slug`,
        method: "get",
        middleware: [isAuth, isAdmin, validateRequestConfig({schema: SlugRouteConfigSchema})],
        handler: findBySlug
    },
];

const router: Router = buildCRUDRoutes<ReservationSchemaFields>({
    model: ReservationModel,
    routes: routes,
    populatePaths: ReservationPopulatePaths,
});

router.get(
    "/query",
    buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema, adminOnly: true}),
    asyncHandler(aggregate({model: ReservationModel})),
);

export {
    router as ReservationCRUDRoutes,
};