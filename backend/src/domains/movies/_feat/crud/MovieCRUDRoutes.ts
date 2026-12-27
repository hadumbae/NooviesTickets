/**
 * @fileoverview Express router configuration for the Movie domain.
 * Provides standard CRUD endpoints and specialized aggregation query interfaces
 * for managing the film catalog.
 */

import {Router} from "express";
import {buildCRUDRoutes, type CRUDRoute} from "@/shared/_feat/generic-crud/routes";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";
import {buildAuthCRUDQueryStageMiddleware, buildUnsetFields} from "@/shared/_feat/middleware";
import {create, destroy, find, findById, findBySlug, paginated, update} from "@/shared/_feat/generic-crud/path-handlers";
import {validateZodSchema} from "@/shared/_utils/schema/validators/validateZodSchema";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";
import {IDRouteConfigSchema, SlugRouteConfigSchema} from "@/shared/_schema/route-config";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {aggregate} from "@/shared/_feat/generic-aggregate";
import type {MovieSchemaFields} from "@/domains/movies/_models/movie/Movie.types";
import {MovieModel} from "@/domains/movies/_models/movie/Movie.model";
import {MovieInputSchema} from "@/domains/movies/_feat/validate-submit/MovieInputSchema";
import {MoviePopulationPaths} from "@/domains/movies/_feat/query-population";
import {MovieQueryMatchStageSchema, MovieQuerySortStageSchema} from "@/domains/movies/_feat/validate-query";

const matchSchema = MovieQueryMatchStageSchema;
const sortSchema = MovieQuerySortStageSchema;

/**
 * CRUD route definitions for the Movie entity.
 */
const routes: CRUDRoute<MovieSchemaFields>[] = [
    {
        /** Basic retrieval of movie records based on query filters (title, genre, etc.). */
        path: "/find",
        method: "get",
        middleware: buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
        handler: find
    },
    {
        /** Paginated retrieval optimized for administrative dashboards and catalog browsers. */
        path: "/paginated",
        method: "get",
        middleware: buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
        handler: paginated
    },
    {
        /** Creation of a new Movie record. */
        path: `/item`,
        method: "post",
        middleware: [isAuth, isAdmin, validateZodSchema(MovieInputSchema)],
        handler: create
    },
    {
        /** Retrieval of a specific Movie by its MongoDB Object ID. */
        path: `/item/:_id`,
        method: "get",
        middleware: [isAuth, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: findById
    },
    {
        /** Retrieval of a specific Movie by its SEO-friendly slug. */
        path: `/item/:slug/slug`,
        method: "get",
        middleware: [isAuth, validateRequestConfig({schema: SlugRouteConfigSchema})],
        handler: findBySlug
    },
    {
        /** Partial update of an existing Movie's metadata (e.g. availability, title, genres). */
        path: `/item/:_id`,
        method: "patch",
        middleware: [
            isAuth,
            isAdmin,
            validateRequestConfig({schema: IDRouteConfigSchema}),
            validateZodSchema(MovieInputSchema),
            buildUnsetFields({model: MovieModel, keys: ["originalTitle", "tagline", "releaseDate", "trailerURL"]}),
        ],
        handler: update
    },
    {
        /** Permanent deletion of a Movie record. */
        path: `/item/:_id`,
        method: "delete",
        middleware: [isAuth, isAdmin, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: destroy
    },
];

/**
 * Orchestrates the creation of the router using the generic CRUD utility factory.
 */
const router: Router = buildCRUDRoutes<MovieSchemaFields>({
    model: MovieModel,
    routes: routes,
    populatePaths: MoviePopulationPaths,
});

/**
 * Advanced aggregation endpoint for complex queries.
 */
router.get(
    "/query",
    buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
    asyncHandler(aggregate({model: MovieModel})),
);

export {
    router as MovieCRUDRoutes,
};