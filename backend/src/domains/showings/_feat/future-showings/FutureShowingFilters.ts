/**
 * @fileoverview The single definition of a "future showing", used by every
 * `futureShowingCount` on theatres and screens.
 *
 * A future showing is one that is still bookable or full (`SCHEDULED` or
 * `SOLD_OUT`) and starts from now on. "Now" is read on each query, never when
 * the module loads.
 */

import type {PipelineStage} from "mongoose";
import type {ShowingStatus} from "@noovies-tickets/common";

/** Showing statuses that count as upcoming. */
export const FutureShowingStatuses: ShowingStatus[] = ["SCHEDULED", "SOLD_OUT"];

/**
 * Builds a populate/find filter for future showings with the current time.
 * Pass the function itself as a virtual's `match` so it runs on each populate.
 */
export function buildFutureShowingMatch() {
    return {
        status: {$in: FutureShowingStatuses},
        startTime: {$gte: new Date()},
    };
}

/**
 * `$match` stage for aggregation lookups. Uses `$$NOW`, so the time is the
 * moment the pipeline runs, even though the stage is a shared constant.
 *
 * Aggregations skip Showing's soft-delete query hook, so this stage filters
 * soft-deleted showings itself, the same way that hook does.
 */
export const FutureShowingMatchStage: PipelineStage.Match = {
    $match: {
        isDeleted: false,
        deletedAt: null,
        status: {$in: FutureShowingStatuses},
        $expr: {$gte: ["$startTime", "$$NOW"]},
    },
};
