/**
 * @fileoverview Utility for transforming URL sort parameters into Mongoose-compatible sort objects.
 */

import type {MongooseSortOrder} from "@noovies-tickets/common";

const ASCENDING_SORT_ORDERS: readonly MongooseSortOrder[] = [1, "1", "asc", "ascending"];

/** Converts any accepted sort order (`1`, `"asc"`, `"-1"`, `"descending"`, ...) to `1` or `-1`. */
function toSortOrder(value: MongooseSortOrder): 1 | -1 {
    return ASCENDING_SORT_ORDERS.includes(value) ? 1 : -1;
}

/**
 * Turns `sortByX` query values into a Mongoose sort object, e.g. `{sortByDateReserved: "desc"}` → `{dateReserved: -1}`.
 * Missing values are dropped.
 */
export function normaliseQuerySort(
    values: Record<string, MongooseSortOrder | undefined | null>
): Record<string, 1 | -1> {
    return Object.fromEntries(
        Object.entries(values)
            .filter((entry): entry is [string, MongooseSortOrder] => entry[1] !== undefined && entry[1] !== null)
            .map(([key, value]) => [
                key.replace(/^sortBy/, '').replace(/^./, (v) => v.toLowerCase()),
                toSortOrder(value),
            ]),
    );
}
