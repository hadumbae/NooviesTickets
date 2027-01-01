/**
 * @fileoverview Runs a booking's reads and writes in one transaction.
 */

import mongoose, {type ClientSession, type HydratedDocument} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import type {ReservationSchemaFields} from "@/domains/reservations/_models/reservation";

/**
 * Runs `book` in a transaction and returns the reservation it saved.
 *
 * Throwing inside `book` aborts the transaction, so nothing it wrote is kept. Write conflicts with
 * another booking are retried by the driver. The returned document is detached from the ended session.
 *
 * @param label - Names the booking type in the log when the database fails.
 * @param book - Does the booking with the given session and returns the saved reservation.
 */
export async function runBookingTransaction(
    label: string,
    book: (session: ClientSession) => Promise<HydratedDocument<ReservationSchemaFields>>,
): Promise<HydratedDocument<ReservationSchemaFields>> {
    const session = await mongoose.startSession();

    try {
        const reservation = await session.withTransaction(() => book(session));

        reservation.$session(null);

        return reservation;
    } catch (error: unknown) {
        const isDriverError = error instanceof mongoose.mongo.MongoError && error.code !== 11000;
        if (!isDriverError) throw error;

        console.error(`[${label}] Booking transaction failed:`, error);
        throw new BookingError({
            statusCode: 500,
            message: "An unknown error occurred trying to reserve tickets.",
            errorCode: "ERR_UNKNOWN_ERROR",
        });
    } finally {
        await session.endSession();
    }
}
