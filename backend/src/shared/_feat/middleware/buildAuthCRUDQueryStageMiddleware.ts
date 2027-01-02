/**
 * @fileoverview Middleware factory that chains authentication and request query parsing middleware for generic CRUD operations.
 */

import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";
import {parseQueryMatchStage} from "@/shared/_feat/middleware/parseQueryMatchStage";
import {parseQuerySortStage} from "@/shared/_feat/middleware/parseQuerySortStage";
import type {ZodType, ZodTypeDef} from "zod";
import type {RequestHandler} from "express";
import type {PipelineStage} from "mongoose";

/** Props configuration for the CRUD query middleware factory. */
type MiddlewareConfig = {
    matchSchema: ZodType<PipelineStage.Match, ZodTypeDef, unknown>;
    sortSchema: ZodType<PipelineStage.Sort, ZodTypeDef, unknown>;
    /** Also requires an admin, checked right after login. For data that isn't every user's to read. */
    adminOnly?: boolean;
};

/** Returns an array of request handlers for authentication, query matching, and sorting operations. */
export function buildAuthCRUDQueryStageMiddleware(
    {matchSchema, sortSchema, adminOnly = false}: MiddlewareConfig
): RequestHandler[] {
    return [
        isAuth,
        ...(adminOnly ? [isAdmin] : []),
        parseQueryMatchStage({schema: matchSchema}),
        parseQuerySortStage({schema: sortSchema}),
    ];
}