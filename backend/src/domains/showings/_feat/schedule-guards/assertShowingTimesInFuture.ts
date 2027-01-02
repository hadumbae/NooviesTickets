/**
 * @fileoverview Guards that a showing isn't created with, or moved to, times that have already passed.
 */

import {ValidationError} from "@noovies-tickets/common";

/** A showing's start and end times. */
export type ShowingTimes = {
    startTime: Date;
    endTime: Date;
};

/**
 * The submitted times to check.
 *
 * `current` is the showing's stored times when it is being edited; leave it out on create.
 * `now` is only there for tests.
 */
export type ShowingTimesCheck = ShowingTimes & {
    current?: ShowingTimes;
    now?: Date;
};

/**
 * Throws a {@link ValidationError} if a new or changed start or end time is not in the future.
 *
 * On create both times must be in the future. On an edit only the times that changed are checked,
 * so a past or running showing can still have its other details edited, and a running showing can
 * have its end pushed later. Past times would make the showing's queue jobs fire at once, leaving a
 * RUNNING or COMPLETED showing that was never open for booking.
 */
export function assertShowingTimesInFuture({startTime, endTime, current, now = new Date()}: ShowingTimesCheck): void {
    const startChanged = !current || current.startTime.getTime() !== startTime.getTime();
    const endChanged = !current || current.endTime.getTime() !== endTime.getTime();

    const issues = (message: string, fields: string[]) =>
        fields.map(field => ({code: "custom" as const, message, path: [field]}));

    const errors = [
        ...(startChanged && startTime <= now
            ? issues("Start time must be in the future.", ["startAtDate", "startAtTime"])
            : []),
        ...(endChanged && endTime <= now
            ? issues("End time must be in the future.", ["endAtDate", "endAtTime"])
            : []),
    ];

    if (errors.length === 0) return;

    throw new ValidationError({
        errorCode: "ERR_REQUEST_VALIDATION",
        statusCode: 422,
        message: errors[0].message,
        raw: {startTime, endTime, current, now},
        errors,
    });
}
