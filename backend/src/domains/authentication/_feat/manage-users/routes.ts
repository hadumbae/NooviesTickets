/**
 * @fileoverview Express router defining endpoints for user registration, authentication, and administrative status management.
 */

import {Router} from "express";
import {hasRefreshToken, isAdmin, isAuth, setRefreshToken} from "@/domains/authentication/_middleware";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {validateZodSchema} from "@/shared/_utils/schema/validators/validateZodSchema";
import {validateZodSchemaAsync} from "@/shared/_utils/schema/validators/validateZodSchemaAsync";
import {ManageUserRouteConfigSchema} from "@/domains/authentication/_feat/manage-users/routeSchema";
import {postRegisterUser, UserRegisterInputSchema} from "@/domains/authentication/_feat/register-user";
import {postLoginUser, UserLoginInputSchema} from "@/domains/authentication/_feat/login-user";
import {
    postChangeUserPassword,
    UserPasswordUpdateInputSchema
} from "@/domains/authentication/_feat/change-user-password";
import {postLogoutUser} from "@/domains/authentication/_feat/logout-user";
import {getCurrentUser} from "@/domains/authentication/_feat/current-user";
import {
    getVerifyAdminStatus,
    postGrantAdminStatus,
    postRevokeAdminStatus
} from "@/domains/authentication/_feat/toggle-admin-status";
import {
    postRefreshUserAuthentication
} from "@/domains/authentication/_feat/manage-refresh-tokens/postRefreshUserAuthentication";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";

const router = Router();

router.post(
    "/register",
    validateZodSchema(UserRegisterInputSchema),
    asyncHandler(postRegisterUser),
);

router.post(
    "/login",
    validateZodSchemaAsync(UserLoginInputSchema),
    asyncHandler(postLoginUser),
);

router.post(
    "/logout",
    [setRefreshToken],
    asyncHandler(postLogoutUser),
);

router.get(
    "/me",
    isAuth,
    asyncHandler(getCurrentUser),
);

router.post(
    "/refresh",
    [hasRefreshToken],
    asyncHandler(postRefreshUserAuthentication),
);

router.post(
    "/password/:userId/update",
    [isAuth, validateRequestConfig({schema: ManageUserRouteConfigSchema}), validateZodSchema(UserPasswordUpdateInputSchema)],
    asyncHandler(postChangeUserPassword),
);

router.get(
    "/status/admin",
    isAuth,
    asyncHandler(getVerifyAdminStatus),
);

router.post(
    "/status/admin/:userId/grant",
    [isAuth, isAdmin, validateRequestConfig({schema: ManageUserRouteConfigSchema})],
    asyncHandler(postGrantAdminStatus),
);

router.post(
    "/status/admin/:userId/revoke",
    [isAuth, isAdmin, validateRequestConfig({schema: ManageUserRouteConfigSchema})],
    asyncHandler(postRevokeAdminStatus),
);

/** Express router instance containing authentication and user management routes. */
export {
    router as AuthManageUsersRoutes,
};