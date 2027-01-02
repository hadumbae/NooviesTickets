/**
 * @fileoverview Keeps the queue jobs that depend on a showing's times in line with the showing as stored.
 */

import type {Types} from "mongoose";
import createHttpError from "http-errors";
import type {ShowingStatus} from "@noovies-tickets/common";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import {addShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/addShowingExpiryJob";
import {removeShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob";
import {setReservationRunningJob} from "@/domains/reservations/_feat/showing-lifecycle/setReservationRunningJob";
import {setReservationCompletedJob} from "@/domains/reservations/_feat/showing-lifecycle/setReservationCompletedJob";

/** The showing fields {@link syncShowingJobs} reads. */
type ShowingJobFields = {
    status: ShowingStatus;
    startTime: Date;
    endTime: Date;
};

/**
 * Reschedules every queue job that depends on a showing's times, from the showing as it is stored now.
 *
 * - `SCHEDULED` or `SOLD_OUT`: the showing's `start` and `complete` jobs, the `showing_running` jobs of its
 *   `RESERVED` and `PAID` reservations, and the `showing_completed` jobs of its `PAID` and `RUNNING` reservations.
 * - `RUNNING`: only the `complete` jobs, since the showing has already started.
 * - Any other status: nothing. Cancelled and completed showings have no jobs left to move.
 *
 * Each job is removed and added again, so running this twice leaves the same jobs, and a failed run can be
 * repeated.
 *
 * @throws {HttpError} 404 - If the showing doesn't exist.
 */
export async function syncShowingJobs(_id: Types.ObjectId): Promise<void> {
    const showing = await ShowingModel
        .findById(_id)
        .select({status: 1, startTime: 1, endTime: 1})
        .lean<ShowingJobFields>();

    if (!showing) throw createHttpError(404, "Showing Not Found.");

    const {status, startTime, endTime} = showing;
    const upcoming = status === "SCHEDULED" || status === "SOLD_OUT";

    if (upcoming) {
        await removeShowingExpiryJob({_id, job: "start"});
        await addShowingExpiryJob({_id, job: "start", time: startTime});
        await setReservationRunningJob({_id, time: startTime});
    }

    if (upcoming || status === "RUNNING") {
        await removeShowingExpiryJob({_id, job: "complete"});
        await addShowingExpiryJob({_id, job: "complete", time: endTime});
        await setReservationCompletedJob({_id, time: endTime});
    }
}
