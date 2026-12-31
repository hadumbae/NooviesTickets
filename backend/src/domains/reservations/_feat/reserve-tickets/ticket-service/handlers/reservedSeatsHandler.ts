/**
 * @fileoverview Handler for Reserved Seating ticket reservations.
 */

import mongoose, {type HydratedDocument, Types} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import type {SeatMapSchemaFields} from "@/domains/seatmaps/_models/seat-map/SeatMap.types";
import type {ReservationSchemaFields} from "@/domains/reservations/_models/reservation";
import type {ReserveTicketPersistenceData} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/persistenceSchema";
import {saveTicketReservation} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/saveTicketReservation";

/** Persistence data constrained to Reserved Seating logic. */
export type ReserveSeatTicketData = Extract<ReserveTicketPersistenceData, { reservationType: "RESERVED_SEATS" }>;

type SeatMapPrice = Pick<SeatMapSchemaFields, "basePrice" | "priceMultiplier" | "overridePrice">;

/**
 * Books specific seats for a showing.
 *
 * The seats are marked `RESERVED` and linked to the reservation, and the reservation is saved,
 * in one transaction. If any seat is already taken, or anything else fails, nothing is kept.
 *
 * @throws {BookingError} 409 - If any requested seat doesn't belong to the showing.
 * @throws {BookingError} 409 - If any requested seat is not 'AVAILABLE'.
 */
export async function reserveSeatedTickets(
    data: ReserveSeatTicketData,
): Promise<HydratedDocument<ReservationSchemaFields>> {
    const {selectedSeating, showing} = data;

    const showingSeats = await SeatMapModel.countDocuments({_id: {$in: selectedSeating}, showing});

    if (showingSeats !== selectedSeating.length) {
        throw new BookingError({
            statusCode: 409,
            message: "Selected seat(s) don't belong to this showing.",
            errorCode: "ERR_INVALID_RESERVATION",
        });
    }

    /** Made up front so the seat maps can point at the reservation before it is saved. */
    const reservationID = new Types.ObjectId();
    const session = await SeatMapModel.startSession();

    try {
        const reservation = await session.withTransaction(async () => {
            const {modifiedCount: heldSeats} = await SeatMapModel.updateMany(
                {_id: {$in: selectedSeating}, showing, status: "AVAILABLE"},
                {status: "RESERVED", reservation: reservationID},
                {session},
            );

            if (heldSeats !== selectedSeating.length) {
                throw new BookingError({
                    statusCode: 409,
                    message: "Seat(s) already reserved.",
                    errorCode: "ERR_SEAT_RESERVED",
                });
            }

            const seating = await SeatMapModel
                .find({_id: {$in: selectedSeating}})
                .select({basePrice: 1, priceMultiplier: 1, overridePrice: 1})
                .session(session)
                .lean<SeatMapPrice[]>();

            const pricePaid = seating
                .map(({overridePrice, basePrice, priceMultiplier}) => overridePrice ?? basePrice * priceMultiplier)
                .reduce((acc, cur) => acc + cur, 0);

            return saveTicketReservation({...data, pricePaid}, {_id: reservationID, session});
        });

        reservation.$session(null);

        return reservation;
    } catch (error: unknown) {
        const isDriverError = error instanceof mongoose.mongo.MongoError && error.code !== 11000;
        if (!isDriverError) throw error;

        console.error("[reserveSeatedTickets] Failed to reserve seats:", error);
        throw new BookingError({
            statusCode: 500,
            message: "An unknown error occurred trying to reserve seats.",
            errorCode: "ERR_UNKNOWN_ERROR",
        });
    } finally {
        await session.endSession();
    }
}
