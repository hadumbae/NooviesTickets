/**
 * @fileoverview Express router configuration for the SeatMap domain.
 * Provides standard CRUD endpoints and specialized aggregation query interfaces
 * for managing real-time seat availability and inventory.
 */

import {Router} from "express";
import {buildCRUDRoutes, type CRUDRoute} from "@/shared/_feat/generic-crud/routes";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";
import {buildAuthCRUDQueryStageMiddleware, buildUnsetFields} from "@/shared/_feat/middleware";
import {create, find, findById, paginated} from "@/shared/_feat/generic-crud/path-handlers";
import {validateZodSchema} from "@/shared/_utils/schema/validators/validateZodSchema";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";
import {IDRouteConfigSchema} from "@/shared/_schema/route-config";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {aggregate} from "@/shared/_feat/generic-aggregate";
import type {SeatMapSchemaFields} from "@/domains/seatmaps/_models/seat-map/SeatMap.types";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {ManualSeatMapCreateInputSchema, SeatMapInputSchema} from "@/domains/seatmaps/_feat/validate-submit/SeatMapInputSchema";
import {validateSeatMapSeat} from "@/domains/seatmaps/_feat/manage-seat-maps/validateSeatMapSeat";
import {deleteSeatMapHandler, updateSeatMapHandler} from "@/domains/seatmaps/_feat/manage-seat-maps/seatMapRouteHandlers";
import {SeatMapQueryMatchStageSchema, SeatMapQuerySortStageSchema} from "@/domains/seatmaps/_feat/validate-query";
import {SeatMapPopulationPaths} from "@/domains/seatmaps/_feat/query-population";
import {handleDuplicateIndex} from "@/domains/seatmaps/_models/seat-map/SeatMap.handlers";
import {verifyReferencesExist} from "@/shared/_feat";
import {TheatreSeatModel} from "@/domains/theatre-seats";
import {ShowingModel} from "@/domains/showings";

const matchSchema = SeatMapQueryMatchStageSchema;
const sortSchema = SeatMapQuerySortStageSchema;

const hasReferences = verifyReferencesExist({
    statusCode: 422,
    refs: [
        {key: "seat", model: TheatreSeatModel},
        {key: "showing", model: ShowingModel},
    ]
});

/**
 * CRUD route definitions for the SeatMap entity.
 */
const routes: CRUDRoute<SeatMapSchemaFields>[] = [
    {
        /** Basic retrieval of seat mappings based on query filters (e.g., all seats for a specific showtime). */
        path: "/find",
        method: "get",
        middleware: buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
        handler: find
    },
    {
        /** Paginated retrieval optimized for administrative inventory logs or large-scale seating audits. */
        path: "/paginated",
        method: "get",
        middleware: buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
        handler: paginated
    },
    {
        /** Manual creation of a seat map entry (typically handled by automated scheduling logic). Real seats on the showing's screen only. */
        path: `/item`,
        method: "post",
        middleware: [isAuth, isAdmin, validateZodSchema(ManualSeatMapCreateInputSchema), hasReferences, validateSeatMapSeat],
        handler: create
    },
    {
        /** Retrieval of a specific seat map record by its MongoDB Object ID. */
        path: `/item/:_id`,
        method: "get",
        middleware: [isAuth, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: findById
    },
    {
        /** Update of a seat's prices, or its availability while it isn't booked. Seat and showing are fixed. */
        path: `/item/:_id`,
        method: "patch",
        middleware: [
            isAuth,
            isAdmin,
            validateRequestConfig({schema: IDRouteConfigSchema}),
            validateZodSchema(SeatMapInputSchema),
            hasReferences,
            buildUnsetFields({model: SeatMapModel, keys: ["overridePrice"]}),
        ],
        handler: updateSeatMapHandler
    },
    {
        /** Permanent removal of a seat mapping entry that isn't booked. */
        path: `/item/:_id`,
        method: "delete",
        middleware: [isAuth, isAdmin, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: deleteSeatMapHandler
    },
];

/**
 * Orchestrates the creation of the router using the generic CRUD utility factory.
 */
const router: Router = buildCRUDRoutes<SeatMapSchemaFields>({
    model: SeatMapModel,
    routes: routes,
    populatePaths: SeatMapPopulationPaths,
    onDuplicateIndex: handleDuplicateIndex,
});

/**
 * Advanced aggregation endpoint for complex seating chart queries.
 */
router.get(
    "/query",
    buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
    asyncHandler(aggregate({model: SeatMapModel})),
);

export {
    router as SeatMapCRUDRoutes,
};