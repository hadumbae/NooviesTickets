/**
 * @fileoverview Service for validating and persisting reservation data to the database.
 */

import {type ClientSession, type HydratedDocument, Types} from "mongoose";
import {ValidationError} from "@noovies-tickets/common";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import {type ReservationSchemaFields} from "@/domains/reservations/_models/reservation/Reservation.types";
import {
    type ReserveTicketPersistenceData,
    ReserveTicketPersistenceSchema
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/persistenceSchema";
import {buildReservationDerivedFields} from "@/domains/reservations/_feat/model-lifecycle/build-derived-fields";

/** Options for {@link saveTicketReservation}. */
export type SaveTicketReservationOptions = {
    /** A pre-generated id, so seat maps can be linked before the reservation is saved. */
    _id?: Types.ObjectId;
    /** The transaction to save in. */
    session?: ClientSession;
};

/**
 * Validates the reservation data, adds its snapshot and slug, and saves it.
 *
 * The returned document is not populated, so it can be returned from inside a transaction.
 */
export async function saveTicketReservation(
    data: ReserveTicketPersistenceData,
    {_id, session}: SaveTicketReservationOptions = {},
): Promise<HydratedDocument<ReservationSchemaFields>> {
    const {data: parsedData, success, error} = ReserveTicketPersistenceSchema.safeParse(data);

    if (!success) {
        throw new ValidationError({
            raw: data,
            errorCode: "ERR_QUERY_VALIDATION",
            message: "Failed to parse ticket checkout input data.",
            errors: error?.errors,
            statusCode: 422,
        });
    }

    const derivedFields = await buildReservationDerivedFields(parsedData);

    const doc = new ReservationModel({...parsedData, ...derivedFields, ...(_id && {_id})});
    await doc.save({session});

    return doc;
}
