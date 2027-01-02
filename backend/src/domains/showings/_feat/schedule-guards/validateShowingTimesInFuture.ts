/**
 * @fileoverview Route middleware that refuses a showing whose new or changed times have already passed.
 */

import type {NextFunction, Request, Response} from "express";
import createHttpError from "http-errors";
import type {IDRouteConfig} from "@/shared/_schema/route-config";
import type {ShowingInput} from "@/domains/showings/_feat/validate-submit/ShowingInputSchema";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import {
    assertShowingTimesInFuture,
    type ShowingTimes,
} from "@/domains/showings/_feat/schedule-guards/assertShowingTimesInFuture";

/**
 * Checks the validated showing body's times against the current time.
 *
 * Goes after `validateZodSchema(ShowingInputSchema)`. On an edit it also goes after
 * `validateRequestConfig({schema: IDRouteConfigSchema})`: the showing's stored times are loaded so
 * only changed times are checked, and a missing showing is a 404.
 */
export async function validateShowingTimesInFuture(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
        const {startTime, endTime} = req.validatedBody as ShowingInput;
        const _id = (req.parsedConfig as IDRouteConfig | undefined)?._id;

        let current: ShowingTimes | undefined;

        if (_id) {
            const showing = await ShowingModel.findById(_id).select({startTime: 1, endTime: 1}).lean<ShowingTimes>();
            if (!showing) throw createHttpError(404, "Showing not found.");
            current = showing;
        }

        assertShowingTimesInFuture({startTime, endTime, current});

        next();
    } catch (error: unknown) {
        next(error);
    }
}
