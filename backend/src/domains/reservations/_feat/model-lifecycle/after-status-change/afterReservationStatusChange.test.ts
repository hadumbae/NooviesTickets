import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";

vi.mock("@/domains/reservations/_feat/reservation-queues/lifecycle/clearReservationLifecycleQueue", () => ({
    clearReservationLifecycleQueue: vi.fn(async () => undefined),
}));

import {
    clearReservationLifecycleQueue
} from "@/domains/reservations/_feat/reservation-queues/lifecycle/clearReservationLifecycleQueue";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import type {ReservationStatus} from "@noovies-tickets/common";

const db = () => mongoose.connection.db!;

const addSeatMap = async (fields: object) => {
    const _id = new Types.ObjectId();
    await db().collection("seatmaps").insertOne({_id, showing: new Types.ObjectId(), seat: new Types.ObjectId(), ...fields});
    return _id;
};

const seatMap = (_id: Types.ObjectId) => db().collection("seatmaps").findOne({_id});

describe("afterReservationStatusChange", () => {
    let mongoServer: MongoMemoryServer;
    let reservation: Types.ObjectId;
    let ownSeat: Types.ObjectId;
    let otherSeat: Types.ObjectId;
    const otherReservation = new Types.ObjectId();

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        vi.mocked(clearReservationLifecycleQueue).mockClear();
        await db().dropDatabase();
        reservation = new Types.ObjectId();
        ownSeat = await addSeatMap({status: "RESERVED", reservation});
        otherSeat = await addSeatMap({status: "RESERVED", reservation: otherReservation});
    });

    /** The other reservation's seat must never change. */
    const expectOtherSeatUntouched = async () => {
        expect(await seatMap(otherSeat)).toMatchObject({status: "RESERVED", reservation: otherReservation});
    };

    it("sells the seats on PAID and keeps the queue", async () => {
        await afterReservationStatusChange({_id: reservation, status: "PAID"});

        expect(await seatMap(ownSeat)).toMatchObject({status: "SOLD", reservation});
        expect(clearReservationLifecycleQueue).not.toHaveBeenCalled();
        await expectOtherSeatUntouched();
    });

    it.each<ReservationStatus>(["CANCELLED", "REFUNDED", "EXPIRED", "INVALID"])(
        "frees the seats on %s and clears the queue",
        async (status) => {
            await afterReservationStatusChange({_id: reservation, status});

            expect(await seatMap(ownSeat)).toMatchObject({status: "AVAILABLE", reservation: null});
            expect(clearReservationLifecycleQueue).toHaveBeenCalledWith(reservation);
            await expectOtherSeatUntouched();
        },
    );

    it("frees sold seats too", async () => {
        await db().collection("seatmaps").updateOne({_id: ownSeat}, {$set: {status: "SOLD"}});

        await afterReservationStatusChange({_id: reservation, status: "REFUNDED"});

        expect(await seatMap(ownSeat)).toMatchObject({status: "AVAILABLE", reservation: null});
    });

    it.each<[ReservationStatus, boolean]>([["RUNNING", false], ["COMPLETED", true]])(
        "leaves sold seats alone on %s",
        async (status, clearsQueue) => {
            await db().collection("seatmaps").updateOne({_id: ownSeat}, {$set: {status: "SOLD"}});

            await afterReservationStatusChange({_id: reservation, status});

            expect(await seatMap(ownSeat)).toMatchObject({status: "SOLD", reservation});
            expect(vi.mocked(clearReservationLifecycleQueue).mock.calls.length > 0).toBe(clearsQueue);
        },
    );

    it("changes nothing on RESERVED", async () => {
        await afterReservationStatusChange({_id: reservation, status: "RESERVED"});

        expect(await seatMap(ownSeat)).toMatchObject({status: "RESERVED", reservation});
        expect(clearReservationLifecycleQueue).not.toHaveBeenCalled();
    });

    it("can run twice", async () => {
        await afterReservationStatusChange({_id: reservation, status: "PAID"});
        await afterReservationStatusChange({_id: reservation, status: "PAID"});

        expect(await seatMap(ownSeat)).toMatchObject({status: "SOLD", reservation});
    });
});
