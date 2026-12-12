import {Router} from "express";
import {isAuth} from "@/domains/authentication/_middleware/isAuth";
import {isAdmin} from "@/domains/authentication/_middleware/isAdmin";
import {uploadImage} from "@/config/image-multr";
import {hasProfileImage} from "@/domains/persons/_feat/update-image/hasProfileImage";
import asyncHandler from "@/shared/_utils/handlers/asyncHandler";
import {validateRequestConfig} from "@/shared/_utils/schema/validators/validateRequestConfig";
import {IDRouteConfigSchema} from "@/shared/_schema/route-config/IDRouteConfigSchema";
import {deleteRemoveProfileImage, patchUpdateProfileImage} from "@/domains/persons/_feat/update-image/controller";

const router = Router();

router.patch(
    "/image/:_id/update",
    [isAuth, isAdmin, validateRequestConfig({schema: IDRouteConfigSchema}), uploadImage.single("profileImage"), hasProfileImage],
    asyncHandler(patchUpdateProfileImage),
);

router.patch(
    "/image/:_id/remove",
    [isAuth, isAdmin, validateRequestConfig({schema: IDRouteConfigSchema})],
    asyncHandler(deleteRemoveProfileImage),
);

export {
    router as PersonAdminImageManagementRoutes
}