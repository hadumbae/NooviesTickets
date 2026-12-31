/**
 * @fileoverview Guards that a showing can still take bookings before any seats or capacity are touched.
 */

import {Types} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";
import type {ReservationType} from "@noovies-tickets/common";

/** The showing fields the bookable check reads. */
export type BookableShowingFields = Pick<ShowingSchemaFields, "status" | "startTime" | "config">;

/** The showing fields {@link assertShowingBookable} fetches and returns. */
export type BookedShowingFields = BookableShowingFields & Pick<ShowingSchemaFields, "_id" | "movie">;

/**
 * Throws a {@link BookingError} if the showing cannot be booked.
 *
 * A showing is bookable only while it is `SCHEDULED`, active and has not started.
 * Sold out is checked before started, so a sold-out showing says so until it ends.
 *
 * @param showing - The showing to check, or `null` if it was not found.
 * @param now - The time to compare `startTime` against.
 */
export function checkShowingBookable(
    showing: BookableShowingFields | null,
    now: Date = new Date(),
): asserts showing {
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
 * Throws a {@link BookingError} if the reservation type doesn't match the showing.
 *
 * Showings with `canReserveSeats` take only seated bookings; all others take only general admission.
 */
export function checkReservationType(showing: BookableShowingFields, reservationType: ReservationType): void {
    const expected: ReservationType = showing.config?.canReserveSeats ? "RESERVED_SEATS" : "GENERAL_ADMISSION";

    if (reservationType !== expected) {
        throw new BookingError({
            statusCode: 409,
            errorCode: "ERR_INVALID_RESERVATION_TYPE",
            message: expected === "RESERVED_SEATS"
                ? "This showing only takes seated bookings."
                : "This showing only takes general admission bookings.",
        });
    }
}

/**
 * Fetches the showing and throws a {@link BookingError} if it cannot be booked with the given reservation type.
 *
 * Soft-deleted showings are left out by the showing find hook, so they count as not found.
 *
 * @returns The showing's id, movie, status, start time and config.
 */
export async function assertShowingBookable(
    showingID: Types.ObjectId,
    reservationType: ReservationType,
): Promise<BookedShowingFields> {
    const showing = await ShowingModel
        .findById(showingID)
        .select({movie: 1, status: 1, startTime: 1, config: 1})
        .lean<BookedShowingFields>();

    checkShowingBookable(showing);
    checkReservationType(showing, reservationType);

    return showing;
}
