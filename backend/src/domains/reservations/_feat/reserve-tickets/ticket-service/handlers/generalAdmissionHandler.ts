/**
 * @fileoverview Handler for General Admission ticket reservations.
 */

import type {HydratedDocument} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";
import {LiveReservationStatuses} from "@/domains/showings/_feat/delete-guards/assertNoLiveReservations";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {ReservationModel, type ReservationSchemaFields} from "@/domains/reservations/_models/reservation";
import type {
    ReserveTicketPersistenceData
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/persistenceSchema";
import {saveTicketReservation} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/saveTicketReservation";
import {runBookingTransaction} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/runBookingTransaction";
import {
    type BookableShowingFields,
    checkReservationType,
    checkShowingBookable,
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/assertShowingBookable";

/** Persistence data constrained to General Admission logic. */
export type ReserveGeneralTicketData = Extract<ReserveTicketPersistenceData, { reservationType: "GENERAL_ADMISSION" }>;

/**
 * Books general admission tickets for a showing.
 *
 * Capacity is the showing's `AVAILABLE` seat maps, so seats an admin has switched off don't count.
 * Taken tickets are those of the showing's live reservations: `RESERVED`, `PAID` and `RUNNING`.
 * General admission bookings never change seat maps, so the two never overlap.
 *
 * The count and the save run in one transaction that first writes the showing's `bookingLock`, so
 * concurrent bookings for the same showing run one after the other and can't oversell it.
 *
 * The bookable check runs again inside the transaction, after the lock, so a showing cancelled,
 * started or switched off since the caller's check can't be booked.
 *
 * @throws {BookingError} 404 - If the showing no longer exists.
 * @throws {BookingError} 409 - If the showing can no longer be booked, or the tickets exceed what is left.
 */
export async function reserveGeneralAdmissionTickets(
    data: ReserveGeneralTicketData,
): Promise<HydratedDocument<ReservationSchemaFields>> {
    const {showing, ticketCount} = data;

    return runBookingTransaction("reserveGeneralAdmissionTickets", async (session) => {
        await ShowingModel.updateOne({_id: showing}, {$inc: {bookingLock: 1}}, {session, timestamps: false});

        const showingDoc = await ShowingModel
            .findById(showing)
            .select({ticketPrice: 1, status: 1, startTime: 1, config: 1})
            .session(session)
            .lean<BookableShowingFields & Pick<ShowingSchemaFields, "ticketPrice">>();

        // Checked again under the lock: the showing may have been cancelled or changed since the early check.
        checkShowingBookable(showingDoc);
        checkReservationType(showingDoc, "GENERAL_ADMISSION");

        const capacity = await SeatMapModel.countDocuments({showing, status: "AVAILABLE"}).session(session);

        const taken = await ReservationModel.aggregate<{ total: number }>([
            {$match: {showing, status: {$in: LiveReservationStatuses}}},
            {$group: {_id: null, total: {$sum: "$ticketCount"}}},
        ]).session(session);

        const remaining = Math.max(capacity - (taken[0]?.total ?? 0), 0);

        if (ticketCount > remaining) {
            throw new BookingError({
                statusCode: 409,
                errorCode: "ERR_SCREEN_FULL",
                message: remaining === 0
                    ? "There are no available seats."
                    : `Only ${remaining} ticket(s) left.`,
            });
        }

        const pricePaid = showingDoc.ticketPrice * ticketCount;

        return saveTicketReservation({...data, pricePaid}, {session});
    });
}
