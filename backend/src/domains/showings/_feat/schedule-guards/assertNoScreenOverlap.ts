/**
 * @fileoverview Guards that a showing doesn't share its screen with another showing at the same time.
 */

import type {Types} from "mongoose";
import {DateTime} from "luxon";
import {ValidationError} from "@noovies-tickets/common";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";

/**
 * The screen and times to check.
 *
 * When a showing is being edited, `excludeID` is its id, so it doesn't clash with its own old times.
 */
export type ScreenSlot = {
    screen: Types.ObjectId;
    startTime: Date;
    endTime: Date;
    excludeID?: Types.ObjectId;
};

/** The clashing showing's fields used in the error message. */
type ClashingShowing = Pick<ShowingSchemaFields, "_id" | "startTime" | "endTime" | "timezone">;

/**
 * Finds a showing on the same screen whose times overlap the given ones.
 *
 * Times are half-open, so a showing may start the moment another ends. Cancelled showings don't
 * count, and soft-deleted ones are left out by the showing find hook.
 */
export function findScreenOverlap({screen, startTime, endTime, excludeID}: ScreenSlot) {
    return ShowingModel
        .findOne({
            screen,
            status: {$ne: "CANCELLED"},
            startTime: {$lt: endTime},
            endTime: {$gt: startTime},
            ...(excludeID && {_id: {$ne: excludeID}}),
        })
        .select({startTime: 1, endTime: 1, timezone: 1})
        .lean<ClashingShowing>();
}

/**
 * Throws a {@link ValidationError} if another showing on the same screen overlaps the given times.
 *
 * The errors sit on the form's start and end time fields, and name the clashing showing's times in its
 * own timezone.
 */
export async function assertNoScreenOverlap(slot: ScreenSlot): Promise<void> {
    const clash = await findScreenOverlap(slot);
    if (!clash) return;

    const format = (date: Date) => DateTime.fromJSDate(date, {zone: clash.timezone}).toFormat("d LLL yyyy, HH:mm");
    const message = `Overlaps another showing on this screen (${format(clash.startTime)} to ${format(clash.endTime)}).`;

    throw new ValidationError({
        errorCode: "ERR_REQUEST_VALIDATION",
        statusCode: 422,
        message,
        raw: {...slot, clashingShowing: clash._id},
        errors: [
            {code: "custom", message, path: ["startAtTime"]},
            {code: "custom", message, path: ["endAtTime"]},
        ],
    });
}
