import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {fetchUserReservationBySlug} from "@/domains/reservations/_feat/fetch-client-reservations/current-user-reservations/fetchUserReservationBySlug";

/** Reservations go in raw, to skip their validation and hooks; the function only reads them. */
const addReservation = async (user: Types.ObjectId, slug: string, extra: object = {}) => {
    const _id = new Types.ObjectId();
    await mongoose.connection.db!.collection("reservations").insertOne({
        _id, user, slug, status: "RESERVED", isDeleted: false, deletedAt: null, ...extra,
    });
    return _id;
};

describe("fetchUserReservationBySlug", () => {
    let mongoServer: MongoMemoryServer;
    const owner = new Types.ObjectId();
    const stranger = new Types.ObjectId();

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        await mongoose.connection.db!.dropDatabase();
    });

    it("returns the user's own reservation", async () => {
        const _id = await addReservation(owner, "mine");

        const reservation = await fetchUserReservationBySlug({userID: owner, slug: "mine"}) as { _id: Types.ObjectId };

        expect(reservation._id.equals(_id)).toBe(true);
    });

    it("gives a 404 for another user's reservation", async () => {
        await addReservation(owner, "mine");

        await expect(fetchUserReservationBySlug({userID: stranger, slug: "mine"}))
            .rejects.toMatchObject({status: 404});
    });

    it("gives a 404 for a slug that doesn't exist", async () => {
        await expect(fetchUserReservationBySlug({userID: owner, slug: "missing"}))
            .rejects.toMatchObject({status: 404});
    });

    it("gives a 404 for a soft-deleted reservation", async () => {
        await addReservation(owner, "gone", {isDeleted: true, deletedAt: new Date()});

        await expect(fetchUserReservationBySlug({userID: owner, slug: "gone"}))
            .rejects.toMatchObject({status: 404});
    });
});
