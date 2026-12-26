/**
 * @fileoverview Express router configuration for the RoleType domain.
 */

import {Router} from "express";
import {buildCRUDRoutes, type CRUDRoute} from "@/shared/_feat/generic-crud/routes";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";
import {buildAuthCRUDQueryStageMiddleware, buildUnsetFields} from "@/shared/_feat/middleware";
import {create, destroy, find, findById, paginated, update} from "@/shared/_feat/generic-crud/path-handlers";
import {validateZodSchema} from "@/shared/_utils/schema/validators/validateZodSchema";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";
import {IDRouteConfigSchema} from "@/shared/_schema/route-config";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {aggregate} from "@/shared/_feat/generic-aggregate";
import {RoleTypeModel} from "@/domains/role-types/_models/RoleType.model";
import {RoleTypeInputSchema} from "@/domains/role-types/_feat/validate-submit";
import type {RoleTypeSchemaFields} from "@/domains/role-types/_models/RoleType.types";
import {RoleTypeQueryMatchStageSchema, RoleTypeQuerySortStageSchema} from "@/domains/role-types/_feat/validate-query";

const matchSchema = RoleTypeQueryMatchStageSchema;
const sortSchema = RoleTypeQuerySortStageSchema;

/**
 * CRUD route definitions for the RoleType entity.
 */
const routes: CRUDRoute<RoleTypeSchemaFields>[] = [
    {
        /** Basic retrieval of roles based on name or department. */
        path: "/find",
        method: "get",
        middleware: buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
        handler: find
    },
    {
        /** Paginated retrieval for administrative role-management tables. */
        path: "/paginated",
        method: "get",
        middleware: buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
        handler: paginated
    },
    {
        /** Definition of a new RoleType. */
        path: `/item`,
        method: "post",
        middleware: [isAuth, isAdmin, validateZodSchema(RoleTypeInputSchema)],
        handler: create
    },
    {
        /** Retrieval of a specific role by its MongoDB Object ID. */
        path: `/item/:_id`,
        method: "get",
        middleware: [isAuth, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: findById
    },
    {
        /** Update of role attributes; optional fields left out of the body (e.g. an emptied description) are unset. */
        path: `/item/:_id`,
        method: "patch",
        middleware: [
            isAuth,
            isAdmin,
            validateRequestConfig({schema: IDRouteConfigSchema}),
            validateZodSchema(RoleTypeInputSchema),
            buildUnsetFields({model: RoleTypeModel, keys: ["description"]}),
        ],
        handler: update
    },
    {
        /** Permanent removal of a role definition. */
        path: `/item/:_id`,
        method: "delete",
        middleware: [isAuth, isAdmin, validateRequestConfig({schema: IDRouteConfigSchema})],
        handler: destroy
    },
];

/**
 * Orchestrates the creation of the router using the generic CRUD utility factory.
 */
const router: Router = buildCRUDRoutes<RoleTypeSchemaFields>({
    model: RoleTypeModel,
    routes: routes,
});

/**
 * Advanced aggregation endpoint for complex organisational queries.
 */
router.get(
    "/query",
    buildAuthCRUDQueryStageMiddleware({matchSchema, sortSchema}),
    asyncHandler(aggregate({model: RoleTypeModel})),
);

export {
    router as RoleTypeCRUDRoutes,
};