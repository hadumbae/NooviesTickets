import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";

vi.mock("@/config/redis", () => ({redisConnection: {}}));
vi.mock("@/domains/reservations/_feat/reservation-queues", () => ({
    addReservationLifecycleJob: vi.fn(async () => undefined),
    removeReservationLifecycleJob: vi.fn(async () => undefined),
}));
vi.mock("@/domains/reservations/_feat/model-lifecycle/after-status-change", () => ({
    afterReservationStatusChange: vi.fn(async () => undefined),
}));
vi.mock("@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob", () => ({
    removeShowingExpiryJob: vi.fn(async () => undefined),
}));

import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import {addReservationLifecycleJob} from "@/domains/reservations/_feat/reservation-queues";
import {checkoutClientReservation} from "@/domains/reservations/_feat/update-client-reservations/checkout-client-reservation";
import {cancelClientReservation} from "@/domains/reservations/_feat/update-client-reservations/cancel-client-reservation";

const db = () => mongoose.connection.db!;
const hours = (n: number) => new Date(Date.now() + n * 3_600_000);

const statusOf = async (_id: Types.ObjectId) => (await db().collection("reservations").findOne({_id}))?.status;

/** Runs a call and returns the error it threw, or `null`. */
const errorOf = (promise: Promise<unknown>) => promise.then(() => null, (error: unknown) => error);

/** Makes the next `findById` return the reservation as it was, while the database already has `status`. */
const readStaleThenChangeTo = async (_id: Types.ObjectId, status: string) => {
    const stale = await db().collection("reservations").findOne({_id});
    await db().collection("reservations").updateOne({_id}, {$set: {status}});
    vi.spyOn(ReservationModel, "findById").mockResolvedValueOnce(ReservationModel.hydrate(stale!) as never);
};

describe("client reservation writers", () => {
    let mongo: MongoMemoryServer;
    let user: Types.ObjectId;
    let showing: Types.ObjectId;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    const addShowing = async (fields: object = {}) => {
        const _id = new Types.ObjectId();
        await db().collection("showings").insertOne({
            _id, slug: `showing-${_id}`, status: "SCHEDULED", startTime: hours(2), endTime: hours(4), isDeleted: false, deletedAt: null, ...fields,
        });
        return _id;
    };

    const addReservation = async (fields: object = {}) => {
        const _id = new Types.ObjectId();
        await db().collection("reservations").insertOne({
            _id, user, showing, slug: `res-${_id}`, status: "RESERVED", expiresAt: hours(1),
            isDeleted: false, deletedAt: null, ...fields,
        });
        return _id;
    };

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
        await db().collection("reservations").deleteMany({});
        await db().collection("showings").deleteMany({});
        user = new Types.ObjectId();
        showing = await addShowing();
    });

    describe("checkoutClientReservation", () => {
        it("marks a held reservation paid and queues its showing jobs", async () => {
            const reservationID = await addReservation();

            const paid = await checkoutClientReservation({userID: user, reservationID});

            expect(paid.status).toBe("PAID");
            expect(paid.isPaid).toBe(true);
            expect(await statusOf(reservationID)).toBe("PAID");
            expect(afterReservationStatusChange).toHaveBeenCalledOnce();
            expect(addReservationLifecycleJob).toHaveBeenCalledTimes(2);
        });

        it("refuses, and keeps the newer status, when the reservation expired after it was read", async () => {
            const reservationID = await addReservation();
            await readStaleThenChangeTo(reservationID, "EXPIRED");

            const error = await errorOf(checkoutClientReservation({userID: user, reservationID}));

            expect(error).toBeInstanceOf(BookingError);
            expect((error as BookingError).statusCode).toBe(409);
            expect(await statusOf(reservationID)).toBe("EXPIRED");
            expect(afterReservationStatusChange).not.toHaveBeenCalled();
        });

        it.each([
            ["cancelled", {status: "CANCELLED"}, "ERR_SHOWING_CANCELLED"],
            ["running", {status: "RUNNING"}, "ERR_SHOWING_STARTED"],
            ["past its start time", {startTime: hours(-1)}, "ERR_SHOWING_STARTED"],
        ])("refuses when the showing is %s", async (_label, fields, errorCode) => {
            showing = await addShowing(fields);
            const reservationID = await addReservation();

            const error = await errorOf(checkoutClientReservation({userID: user, reservationID}));

            expect((error as BookingError).errorCode).toBe(errorCode);
            expect(await statusOf(reservationID)).toBe("RESERVED");
        });

        it("allows checkout on a sold-out showing", async () => {
            showing = await addShowing({status: "SOLD_OUT"});
            const reservationID = await addReservation();

            expect((await checkoutClientReservation({userID: user, reservationID})).status).toBe("PAID");
        });

        it("refuses someone else's reservation", async () => {
            const reservationID = await addReservation();

            const error = await errorOf(checkoutClientReservation({userID: new Types.ObjectId(), reservationID}));

            expect((error as BookingError).statusCode).toBe(403);
            expect(await statusOf(reservationID)).toBe("RESERVED");
        });
    });

    describe("cancelClientReservation", () => {
        it.each(["RESERVED", "PAID"])("cancels a %s reservation", async (status) => {
            const reservationID = await addReservation({status});

            const cancelled = await cancelClientReservation({userID: user, reservationID});

            expect(cancelled.status).toBe("CANCELLED");
            expect(await statusOf(reservationID)).toBe("CANCELLED");
            expect(afterReservationStatusChange).toHaveBeenCalledOnce();
        });

        it("refuses, and keeps the newer status, when the reservation expired after it was read", async () => {
            const reservationID = await addReservation();
            await readStaleThenChangeTo(reservationID, "EXPIRED");

            const error = await errorOf(cancelClientReservation({userID: user, reservationID}));

            expect((error as BookingError).statusCode).toBe(409);
            expect(await statusOf(reservationID)).toBe("EXPIRED");
        });

        it("returns a finished reservation unchanged", async () => {
            const reservationID = await addReservation({status: "EXPIRED"});

            expect((await cancelClientReservation({userID: user, reservationID})).status).toBe("EXPIRED");
            expect(afterReservationStatusChange).not.toHaveBeenCalled();
        });
    });
});
