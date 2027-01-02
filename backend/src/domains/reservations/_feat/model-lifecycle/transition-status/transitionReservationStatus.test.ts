import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";

vi.mock("@/config/redis", () => ({redisConnection: {}}));

import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {transitionReservationStatus} from "@/domains/reservations/_feat/model-lifecycle/transition-status";

const reservations = () => mongoose.connection.db!.collection("reservations");

describe("transitionReservationStatus", () => {
    let mongo: MongoMemoryServer;
    let _id: Types.ObjectId;
    const user = new Types.ObjectId();

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    beforeEach(async () => {
        await reservations().deleteMany({});
        _id = new Types.ObjectId();
        await reservations().insertOne({_id, user, status: "RESERVED", isDeleted: false, deletedAt: null});
    });

    it("moves a reservation that is still in the expected status", async () => {
        const datePaid = new Date();
        const updated = await transitionReservationStatus({_id, from: "RESERVED", set: {status: "PAID", datePaid}});

        expect(updated?.status).toBe("PAID");
        expect((await reservations().findOne({_id}))?.status).toBe("PAID");
    });

    it("accepts several statuses to move from", async () => {
        const updated = await transitionReservationStatus({
            _id, from: ["RESERVED", "PAID"], set: {status: "CANCELLED", dateCancelled: new Date()},
        });

        expect(updated?.status).toBe("CANCELLED");
    });

    it("returns null and changes nothing when the status has moved on", async () => {
        await reservations().updateOne({_id}, {$set: {status: "EXPIRED"}});

        const updated = await transitionReservationStatus({_id, from: "RESERVED", set: {status: "PAID", datePaid: new Date()}});

        expect(updated).toBeNull();
        expect((await reservations().findOne({_id}))?.status).toBe("EXPIRED");
    });

    it("returns null when an extra condition no longer holds", async () => {
        const updated = await transitionReservationStatus({
            _id, from: "RESERVED", where: {user: new Types.ObjectId()}, set: {status: "PAID", datePaid: new Date()},
        });

        expect(updated).toBeNull();
        expect((await reservations().findOne({_id}))?.status).toBe("RESERVED");
    });
});
