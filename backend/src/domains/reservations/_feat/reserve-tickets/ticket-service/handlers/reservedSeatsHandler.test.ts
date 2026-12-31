import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {
    reserveSeatedTickets,
    type ReserveSeatTicketData,
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/handlers/reservedSeatsHandler";

describe("reserveSeatedTickets seat ownership", () => {
    let mongoServer: MongoMemoryServer;
    const db = () => mongoose.connection.db!;

    /** Seat maps go in raw; only `showing` and `status` matter to the ownership check. */
    const addSeatMap = async (showing: Types.ObjectId) => {
        const _id = new Types.ObjectId();
        await db().collection("seatmaps").insertOne({_id, showing, seat: new Types.ObjectId(), status: "AVAILABLE"});
        return _id;
    };

    const booking = (showing: Types.ObjectId, selectedSeating: Types.ObjectId[]): ReserveSeatTicketData => ({
        showing,
        movie: new Types.ObjectId(),
        user: new Types.ObjectId(),
        currency: "EUR",
        reservationType: "RESERVED_SEATS",
        ticketCount: selectedSeating.length,
        selectedSeating,
        status: "RESERVED",
        dateReserved: new Date(),
        expiresAt: new Date(),
        pricePaid: 0,
    });

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        await db().dropDatabase();
    });

    it("refuses seats from another showing and leaves them untouched", async () => {
        const showing = new Types.ObjectId();
        const other = new Types.ObjectId();
        const own = await addSeatMap(showing);
        const foreign = await addSeatMap(other);

        const error = await reserveSeatedTickets(booking(showing, [own, foreign])).catch((e) => e);

        expect(error).toBeInstanceOf(BookingError);
        expect((error as BookingError).errorCode).toBe("ERR_INVALID_RESERVATION");
        expect(await db().collection("seatmaps").countDocuments({status: "AVAILABLE"})).toBe(2);
    });

    it("refuses seat map ids that don't exist", async () => {
        const showing = new Types.ObjectId();
        const own = await addSeatMap(showing);

        const error = await reserveSeatedTickets(booking(showing, [own, new Types.ObjectId()])).catch((e) => e);

        expect((error as BookingError).errorCode).toBe("ERR_INVALID_RESERVATION");
    });
});
