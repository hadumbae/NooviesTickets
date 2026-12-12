/**
 * @fileoverview Express controllers for managing Person profile image lifecycle.
 * Routes requests for image updates and removals to the service layer.
 */

import type {Request, Response} from "express";
import type {IDRouteConfig} from "@/shared/_schema/route-config/IDRouteConfigSchema";
import {deleteProfileImage, updateProfileImage} from "@/domains/persons/_feat/update-image/service";

/**
 * Patches a person's profile image.
 * Expects a multipart/form-data request with an 'image' file.
 */
export async function patchUpdateProfileImage(req: Request, res: Response): Promise<Response> {
    const {_id: personID} = req.parsedConfig as IDRouteConfig;
    const profileImage = req.file as Express.Multer.File;

    await updateProfileImage({_id: personID, image: profileImage});

    return res.status(200).json({message: "Image updated."});
}

/**
 * Deletes a person's profile image and cleans up the remote asset.
 */
export async function deleteRemoveProfileImage(req: Request, res: Response): Promise<Response> {
    const {_id: personID} = req.parsedConfig as IDRouteConfig;

    await deleteProfileImage({_id: personID});

    return res.status(200).json({message: "Image removed."});
}