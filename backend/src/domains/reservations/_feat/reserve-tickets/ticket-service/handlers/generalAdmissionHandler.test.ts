import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryReplSet} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";

/** The snapshot reads the showing, movie and screen; these tests are about the count and the transaction. */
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
            selectedSeats: null,
            startTime: new Date(Date.now() + 86_400_000),
            endTime: new Date(Date.now() + 90_000_000),
            language: "en",
            subtitleLanguages: ["en"],
        },
    })),
}));

import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import {
    reserveGeneralAdmissionTickets,
    type ReserveGeneralTicketData,
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/handlers/generalAdmissionHandler";

const db = () => mongoose.connection.db!;
const updatedAt = new Date("2026-01-01T00:00:00Z");

/** Showings and seat maps go in raw, to skip their save hooks (seat map building, queue jobs). */
const addShowing = async (fields: Record<string, unknown> = {}) => {
    const _id = new Types.ObjectId();
    await db().collection("showings").insertOne({
        _id, slug: `showing-${_id}`, ticketPrice: 12, isDeleted: false, deletedAt: null, updatedAt,
        status: "SCHEDULED", startTime: new Date(Date.now() + 86_400_000),
        config: {isActive: true, canReserveSeats: false},
        ...fields,
    });
    return _id;
};

const addSeatMaps = (showing: Types.ObjectId, count: number, status = "AVAILABLE") =>
    db().collection("seatmaps").insertMany(
        Array.from({length: count}, () => ({showing, seat: new Types.ObjectId(), status, basePrice: 12, priceMultiplier: 1})),
    );

/** Only `showing`, `status` and `ticketCount` matter to the count; the code and slug are unique. */
const addReservation = (showing: Types.ObjectId, status: string, ticketCount: number) => {
    const _id = new Types.ObjectId();
    return db().collection("reservations").insertOne({
        _id, showing, status, ticketCount, reservationType: "GENERAL_ADMISSION", uniqueCode: `code-${_id}`, slug: `reservation-${_id}`,
    });
};

const booking = (showing: Types.ObjectId, ticketCount: number): ReserveGeneralTicketData => ({
    showing,
    movie: new Types.ObjectId(),
    user: new Types.ObjectId(),
    currency: "EUR",
    reservationType: "GENERAL_ADMISSION",
    ticketCount,
    status: "RESERVED",
    dateReserved: new Date(),
    expiresAt: new Date(Date.now() + 86_400_000),
    pricePaid: 0,
});

/** Runs the booking and returns the error it threw, or `null` if it went through. */
const attempt = (data: ReserveGeneralTicketData) =>
    reserveGeneralAdmissionTickets(data).then(() => null, (error: unknown) => error);

describe("reserveGeneralAdmissionTickets", () => {
    let replSet: MongoMemoryReplSet;
    let showing: Types.ObjectId;

    beforeAll(async () => {
        replSet = await MongoMemoryReplSet.create({replSet: {count: 1}});
        await mongoose.connect(replSet.getUri());
        // Build the collections and indexes up front, so they aren't created inside a transaction.
        await Promise.all([SeatMapModel.init(), ShowingModel.init(), ReservationModel.init()]);
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await replSet.stop();
    });

    beforeEach(async () => {
        await Promise.all(["seatmaps", "showings", "reservations"].map((name) => db().collection(name).deleteMany({})));
        showing = await addShowing();
    });

    it("books within capacity and prices the tickets", async () => {
        await addSeatMaps(showing, 5);

        const reservation = await reserveGeneralAdmissionTickets(booking(showing, 3));

        expect(reservation.pricePaid).toBe(36);
        expect(reservation.ticketCount).toBe(3);
        expect(await ReservationModel.countDocuments({_id: reservation._id})).toBe(1);
    });

    it("counts held, paid and running tickets, and nothing else", async () => {
        await addSeatMaps(showing, 6);
        await addReservation(showing, "RESERVED", 2);
        await addReservation(showing, "PAID", 1);
        await addReservation(showing, "RUNNING", 1);
        for (const status of ["CANCELLED", "REFUNDED", "EXPIRED", "INVALID", "COMPLETED"]) {
            await addReservation(showing, status, 5);
        }
        await addReservation(new Types.ObjectId(), "PAID", 5);

        const tooMany = await attempt(booking(showing, 3));
        expect(tooMany).toBeInstanceOf(BookingError);
        expect((tooMany as BookingError).errorCode).toBe("ERR_SCREEN_FULL");
        expect((tooMany as BookingError).message).toBe("Only 2 ticket(s) left.");

        expect(await attempt(booking(showing, 2))).toBeNull();
    });

    it("doesn't count seats that are switched off", async () => {
        await addSeatMaps(showing, 3);
        await addSeatMaps(showing, 2, "UNAVAILABLE");

        expect((await attempt(booking(showing, 4)) as BookingError).message).toBe("Only 3 ticket(s) left.");
    });

    it("refuses a showing with no available seats", async () => {
        const error = await attempt(booking(showing, 1));

        expect((error as BookingError).errorCode).toBe("ERR_SCREEN_FULL");
        expect((error as BookingError).message).toBe("There are no available seats.");
    });

    it.each([
        ["cancelled", {status: "CANCELLED"}, "ERR_SHOWING_CANCELLED"],
        ["started", {startTime: new Date(Date.now() - 60_000)}, "ERR_SHOWING_STARTED"],
        ["switched off", {config: {isActive: false, canReserveSeats: false}}, "ERR_SHOWING_UNAVAILABLE"],
        ["seated", {config: {isActive: true, canReserveSeats: true}}, "ERR_INVALID_RESERVATION_TYPE"],
    ])("refuses a showing that is %s, and keeps nothing", async (_label, fields, errorCode) => {
        const unbookable = await addShowing(fields);
        await addSeatMaps(unbookable, 5);

        expect((await attempt(booking(unbookable, 1)) as BookingError).errorCode).toBe(errorCode);
        expect(await ReservationModel.countDocuments({showing: unbookable})).toBe(0);
        expect((await db().collection("showings").findOne({_id: unbookable}))?.bookingLock).toBeUndefined();
    });

    it("never oversells when bookings race", async () => {
        await addSeatMaps(showing, 3);

        const errors = await Promise.all(Array.from({length: 5}, () => attempt(booking(showing, 1))));

        expect(errors.filter((e) => e === null)).toHaveLength(3);
        expect(errors.filter((e) => e instanceof BookingError && e.errorCode === "ERR_SCREEN_FULL")).toHaveLength(2);
        expect(await ReservationModel.countDocuments({showing})).toBe(3);
    });

    it("leaves the showing's updatedAt alone", async () => {
        await addSeatMaps(showing, 2);

        await reserveGeneralAdmissionTickets(booking(showing, 1));

        const doc = await db().collection("showings").findOne({_id: showing});
        expect(doc?.updatedAt).toEqual(updatedAt);
        expect(doc?.bookingLock).toBe(1);
    });

    it("keeps bookingLock out of normal queries", async () => {
        await addSeatMaps(showing, 2);
        await reserveGeneralAdmissionTickets(booking(showing, 1));

        const lean = await ShowingModel.findById(showing).lean();
        expect(lean).not.toHaveProperty("bookingLock");
    });
});
