/**
 * @fileoverview Route middleware that refuses a showing whose times clash with another on its screen.
 */

import type {NextFunction, Request, Response} from "express";
import type {IDRouteConfig} from "@/shared/_schema/route-config";
import type {ShowingInput} from "@/domains/showings/_feat/validate-submit/ShowingInputSchema";
import {assertNoScreenOverlap} from "@/domains/showings/_feat/schedule-guards/assertNoScreenOverlap";

/**
 * Checks the validated showing body against the other showings on its screen.
 *
 * Goes after `validateZodSchema(ShowingInputSchema)`. On an edit it also goes after
 * `validateRequestConfig({schema: IDRouteConfigSchema})`, whose parsed `_id` is left out of the check.
 */
export async function validateNoScreenOverlap(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
        const {screen, startTime, endTime} = req.validatedBody as ShowingInput;
        const excludeID = (req.parsedConfig as IDRouteConfig | undefined)?._id;

        await assertNoScreenOverlap({screen, startTime, endTime, excludeID});

        next();
    } catch (error: unknown) {
        next(error);
    }
}
