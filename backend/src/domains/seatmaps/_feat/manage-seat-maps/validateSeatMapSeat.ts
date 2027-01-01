/**
 * @fileoverview Route middleware that only lets real seats on the showing's screen get seat maps.
 */

import type {NextFunction, Request, Response} from "express";
import type {Types} from "mongoose";
import {ValidationError} from "@noovies-tickets/common";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import {TheatreSeatModel} from "@/domains/theatre-seats/_models/TheatreSeat.model";
import type {SeatMapInput} from "@/domains/seatmaps/_feat/validate-submit/SeatMapInputSchema";

/**
 * Refuses a seat map for an aisle or stair, or for a seat on another screen, with a 422 on `seat`.
 *
 * Goes after the input validator and `verifyReferencesExist`, which already refuse missing seats and showings.
 */
export async function validateSeatMapSeat(req: Request, _res: Response, next: NextFunction): Promise<void> {
    try {
        const {seat, showing} = req.validatedBody as SeatMapInput;

        const [showingDoc, seatDoc] = await Promise.all([
            ShowingModel
                .findById(showing)
                .select({screen: 1})
                .lean<{ screen: Types.ObjectId }>(),
            TheatreSeatModel
                .findById(seat)
                .select({screen: 1, layoutType: 1})
                .lean<{ screen: Types.ObjectId; layoutType: string }>(),
        ]);

        const message =
            seatDoc && seatDoc.layoutType !== "SEAT"
                ? "Only seats can have seat maps, not aisles or stairs."
                : seatDoc && showingDoc && !seatDoc.screen.equals(showingDoc.screen)
                    ? "This seat isn't on the showing's screen."
                    : null;

        if (message) {
            throw new ValidationError({
                errorCode: "ERR_REQUEST_VALIDATION",
                statusCode: 422,
                message,
                errors: [{code: "custom", message, path: ["seat"]}],
            });
        }

        next();
    } catch (error: unknown) {
        next(error);
    }
}
