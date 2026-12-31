/**
 * @fileoverview Guards that a showing can still take bookings before any seats or capacity are touched.
 */

import {Types} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";

/** The showing fields the bookable check reads. */
export type BookableShowingFields = Pick<ShowingSchemaFields, "status" | "startTime" | "config">;

/**
 * Throws a {@link BookingError} if the showing cannot be booked.
 *
 * A showing is bookable only while it is `SCHEDULED`, active and has not started.
 * Sold out is checked before started, so a sold-out showing says so until it ends.
 *
 * @param showing - The showing to check, or `null` if it was not found.
 * @param now - The time to compare `startTime` against.
 */
export function checkShowingBookable(showing: BookableShowingFields | null, now: Date = new Date()): void {
    if (!showing) {
        throw new BookingError({statusCode: 404, errorCode: "ERR_SHOWING_NOT_FOUND", message: "Showing not found."});
    }

    const {status, startTime, config} = showing;

    if (status === "CANCELLED") {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_SHOWING_CANCELLED",
            message: "This showing has been cancelled."
        });
    }

    if (status === "SOLD_OUT") {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_SHOWING_SOLD_OUT",
            message: "This showing is sold out."
        });
    }

    if (status === "RUNNING" || status === "COMPLETED" || startTime.getTime() <= now.getTime()) {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_SHOWING_STARTED",
            message: "This showing has already started."
        });
    }

    if (!config?.isActive) {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_SHOWING_UNAVAILABLE",
            message: "This showing is not available for booking."
        });
    }
}

/**
 * Fetches the showing and throws a {@link BookingError} if it cannot be booked.
 *
 * Soft-deleted showings are left out by the showing find hook, so they count as not found.
 */
export async function assertShowingBookable(showingID: Types.ObjectId): Promise<void> {
    const showing = await ShowingModel
        .findById(showingID)
        .select({status: 1, startTime: 1, config: 1})
        .lean<BookableShowingFields>();

    checkShowingBookable(showing);
}
