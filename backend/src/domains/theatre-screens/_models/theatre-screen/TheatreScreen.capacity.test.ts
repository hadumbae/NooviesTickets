import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {ValidationError} from "@noovies-tickets/common";

import {TheatreModel} from "@/domains/theatres/_models/theatre/Theatre.model";
import {TheatreScreenModel} from "@/domains/theatre-screens/_models/theatre-screen/TheatreScreen.model";
import {TheatreSeatModel} from "@/domains/theatre-seats/_models/TheatreSeat.model";

const location = {city: "Berlin", country: "DE", timezone: "Europe/Berlin"};

describe("TheatreScreen capacity guard", () => {
    let mongoServer: MongoMemoryServer;
    let theatre: Types.ObjectId;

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
        theatre = (await TheatreModel.create({name: "Nordlicht", location}))._id;
    });

    const screen = (name: string, capacity: number) =>
        TheatreScreenModel.create({name, capacity, theatre, screenType: "2D"});

    it("refuses lowering capacity below the seats already there", async () => {
        const a = await screen("A", 3);
        for (const n of [1, 2]) {
            await TheatreSeatModel.create({
                theatre, screen: a._id, row: "A", x: n, y: 1,
                layoutType: "SEAT", seatNumber: n, seatType: "REGULAR", isAvailable: true, priceMultiplier: 1,
            });
        }

        a.capacity = 2;
        await expect(a.save()).resolves.toBeDefined();

        a.capacity = 1;
        const error = await a.save().catch(e => e);
        expect(error).toBeInstanceOf(ValidationError);
        expect(error.errors[0]).toMatchObject({path: ["capacity"]});
    });
});
