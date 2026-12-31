import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryReplSet} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";

/** The snapshot reads the showing, movie, screen and seats; these tests are about the seats and the transaction. */
vi.mock("@/domains/reservations/_feat/model-lifecycle/build-derived-fields", () => ({
    buildReservationDerivedFields: vi.fn(async ({ticketCount, pricePaid, reservationType}) => ({
        slug: `reservation-${new Types.ObjectId()}`,
        snapshot: {
            theatre: {name: "Nordlicht", city: "Berlin", country: "DE", timezone: "Europe/Berlin"},
            screen: {theatre: new Types.ObjectId(), name: "A", screenType: "2D"},
            movie: {title: "Film", genres: [], country: "DE", runtime: 90},
            ticketCount,
            pricePaid,
            reservationType,
            selectedSeats: [{seatMap: new Types.ObjectId(), seatIdentifier: "A-1", seatType: "REGULAR", pricePaid: 10}],
            startTime: new Date(Date.now() + 86_400_000),
            endTime: new Date(Date.now() + 90_000_000),
            language: "en",
            subtitleLanguages: ["en"],
        },
    })),
}));

import {buildReservationDerivedFields} from "@/domains/reservations/_feat/model-lifecycle/build-derived-fields";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import {
    reserveSeatedTickets,
    type ReserveSeatTicketData,
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/handlers/reservedSeatsHandler";

const db = () => mongoose.connection.db!;

/** Seat maps go in raw, to skip the seat map hooks. */
const addSeatMap = async (showing: Types.ObjectId, fields: object = {}) => {
    const _id = new Types.ObjectId();
    await db().collection("seatmaps").insertOne({
        _id,
        showing,
        seat: new Types.ObjectId(),
        status: "AVAILABLE",
        basePrice: 10,
        priceMultiplier: 1.5,
        overridePrice: null,
        ...fields,
    });
    return _id;
};

const seatMap = (_id: Types.ObjectId) => db().collection("seatmaps").findOne({_id});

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
    expiresAt: new Date(Date.now() + 86_400_000),
    pricePaid: 0,
});

const errorCode = (error: unknown) => (error instanceof BookingError ? error.errorCode : error);

describe("reserveSeatedTickets", () => {
    let replSet: MongoMemoryReplSet;
    let showing: Types.ObjectId;

    beforeAll(async () => {
        replSet = await MongoMemoryReplSet.create({replSet: {count: 1}});
        await mongoose.connect(replSet.getUri());
        // Build the collections and indexes up front, so they aren't created inside a transaction.
        await Promise.all([SeatMapModel.init(), ReservationModel.init()]);
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await replSet.stop();
    });

    beforeEach(async () => {
        vi.mocked(buildReservationDerivedFields).mockClear();
        await Promise.all([
            db().collection("seatmaps").deleteMany({}),
            db().collection("reservations").deleteMany({}),
        ]);
        showing = new Types.ObjectId();
    });

    it("links the seats to the saved reservation and prices them", async () => {
        const a = await addSeatMap(showing);
        const b = await addSeatMap(showing, {overridePrice: 7});

        const reservation = await reserveSeatedTickets(booking(showing, [a, b]));

        for (const _id of [a, b]) {
            expect(await seatMap(_id)).toMatchObject({status: "RESERVED", reservation: reservation._id});
        }

        expect(reservation.pricePaid).toBe(10 * 1.5 + 7);
        expect(await ReservationModel.countDocuments({_id: reservation._id})).toBe(1);
    });

    it("refuses seats from another showing and leaves them untouched", async () => {
        const own = await addSeatMap(showing);
        const foreign = await addSeatMap(new Types.ObjectId());

        const error = await reserveSeatedTickets(booking(showing, [own, foreign])).catch((e) => e);

        expect(errorCode(error)).toBe("ERR_INVALID_RESERVATION");
        expect(await db().collection("seatmaps").countDocuments({status: "AVAILABLE", reservation: null})).toBe(2);
    });

    it("refuses seat map ids that don't exist", async () => {
        const own = await addSeatMap(showing);

        const error = await reserveSeatedTickets(booking(showing, [own, new Types.ObjectId()])).catch((e) => e);

        expect(errorCode(error)).toBe("ERR_INVALID_RESERVATION");
    });

    it("keeps nothing when one of the seats is taken", async () => {
        const free = await addSeatMap(showing);
        const taken = await addSeatMap(showing, {status: "SOLD", reservation: new Types.ObjectId()});

        const error = await reserveSeatedTickets(booking(showing, [free, taken])).catch((e) => e);

        expect(errorCode(error)).toBe("ERR_SEAT_RESERVED");
        expect(await seatMap(free)).toMatchObject({status: "AVAILABLE"});
        expect((await seatMap(free))?.reservation ?? null).toBeNull();
        expect(await ReservationModel.countDocuments()).toBe(0);
    });

    it("frees the seats again when saving the reservation fails", async () => {
        const a = await addSeatMap(showing);
        vi.mocked(buildReservationDerivedFields).mockRejectedValueOnce(new Error("snapshot failed"));

        const error = await reserveSeatedTickets(booking(showing, [a])).catch((e) => e);

        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe("snapshot failed");
        expect(await seatMap(a)).toMatchObject({status: "AVAILABLE"});
        expect((await seatMap(a))?.reservation ?? null).toBeNull();
        expect(await ReservationModel.countDocuments()).toBe(0);
    });

    it("lets only one of two bookings racing for the same seat through", async () => {
        const contested = await addSeatMap(showing);
        const other = await addSeatMap(showing);

        const results = await Promise.allSettled([
            reserveSeatedTickets(booking(showing, [contested])),
            reserveSeatedTickets(booking(showing, [contested, other])),
        ]);

        const won = results.filter((r) => r.status === "fulfilled");
        const lost = results.filter((r) => r.status === "rejected");

        expect(won).toHaveLength(1);
        expect(lost).toHaveLength(1);
        expect(errorCode((lost[0] as PromiseRejectedResult).reason)).toBe("ERR_SEAT_RESERVED");

        const winner = (won[0] as PromiseFulfilledResult<{ _id: Types.ObjectId }>).value;
        expect(await seatMap(contested)).toMatchObject({status: "RESERVED", reservation: winner._id});
        expect(await ReservationModel.countDocuments()).toBe(1);

        // If the two-seat booking lost, its other seat must have been let go.
        const otherSeat = await seatMap(other);
        if (otherSeat?.status === "AVAILABLE") expect(otherSeat.reservation ?? null).toBeNull();
        else expect(otherSeat).toMatchObject({status: "RESERVED", reservation: winner._id});
    });
});
