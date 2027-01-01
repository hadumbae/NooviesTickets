import {afterAll, beforeAll, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {ShowingSeatMapVirtualPipelines} from "@/domains/showings/_feat/query-population/ShowingSeatMapVirtualPipelines";

describe("ShowingSeatMapVirtualPipelines", () => {
    let mongo: MongoMemoryServer;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    it("counts the showing's seat maps by status", async () => {
        const db = mongoose.connection.db!;
        const showing = new Types.ObjectId();
        const statuses = ["AVAILABLE", "AVAILABLE", "RESERVED", "SOLD", "SOLD", "SOLD", "UNAVAILABLE"];

        await db.collection("showings").insertOne({_id: showing});
        // Raw inserts into the model's own collection, so the lookup name is checked against the real one.
        await db.collection(SeatMapModel.collection.collectionName).insertMany([
            ...statuses.map((status) => ({showing, seat: new Types.ObjectId(), status})),
            {showing: new Types.ObjectId(), seat: new Types.ObjectId(), status: "AVAILABLE"},
        ]);

        const [counts] = await db.collection("showings")
            .aggregate([{$match: {_id: showing}}, ...ShowingSeatMapVirtualPipelines])
            .toArray();

        expect(counts).toMatchObject({
            seatMapCount: 7,
            availableSeatsCount: 2,
            reservedSeatsCount: 1,
            soldSeatsCount: 3,
            unavailableSeatsCount: 1,
        });
    });
});
