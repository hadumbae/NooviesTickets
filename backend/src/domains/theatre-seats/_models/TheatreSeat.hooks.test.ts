import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Schema, Types} from "mongoose";
import {ValidationError} from "@noovies-tickets/common";

import {TheatreSeatModel} from "@/domains/theatre-seats/_models/TheatreSeat.model";

// The ref check looks TheatreScreen up by name. A stub keeps the real model's
// import chain (Showing, SeatMap, ...) out of this test.
if (!mongoose.models.TheatreScreen) {
    mongoose.model("TheatreScreen", new Schema({theatre: Schema.Types.ObjectId, capacity: Number}));
}

const theatre = new Types.ObjectId();
const otherTheatre = new Types.ObjectId();
const screen = new Types.ObjectId();

const seat = (overrides: Record<string, unknown> = {}) => ({
    theatre, screen, row: "A", x: 3, y: 1,
    layoutType: "SEAT", seatNumber: 12, seatType: "REGULAR", isAvailable: true, priceMultiplier: 1,
    ...overrides,
});

describe("TheatreSeat hooks", () => {
    let mongoServer: MongoMemoryServer;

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
        await mongoose.connection.collection("theatrescreens").insertOne({_id: screen, theatre, capacity: 2});
    });

    describe("slug", () => {
        it("builds a seat's slug from its row and seat number", async () => {
            const doc = await TheatreSeatModel.create(seat());
            expect(doc.slug).toMatch(/^a-12-[a-z0-9]{6}$/);
        });

        it("builds an aisle's slug from its layout type, row and x", async () => {
            const doc = await TheatreSeatModel.create(seat({
                layoutType: "AISLE", seatNumber: undefined, seatType: undefined,
                isAvailable: undefined, priceMultiplier: undefined,
            }));
            expect(doc.slug).toMatch(/^aisle-a-3-[a-z0-9]{6}$/);
        });

        it("rebuilds the slug when the seat number changes, and keeps it otherwise", async () => {
            const doc = await TheatreSeatModel.create(seat());
            const first = doc.slug;

            doc.priceMultiplier = 1.5;
            await doc.save();
            expect(doc.slug).toBe(first);

            doc.seatNumber = 13;
            await doc.save();
            expect(doc.slug).toMatch(/^a-13-[a-z0-9]{6}$/);
        });
    });

    describe("references", () => {
        it("accepts a screen that belongs to the theatre", async () => {
            await expect(TheatreSeatModel.create(seat())).resolves.toBeDefined();
        });

        it("rejects a screen that does not exist", async () => {
            const error = await TheatreSeatModel.create(seat({screen: new Types.ObjectId()})).catch(e => e);
            expect(error).toBeInstanceOf(ValidationError);
            expect(error.errors[0]).toMatchObject({path: ["screen"], message: "Screen not found."});
        });

        it("rejects a screen from another theatre, on create and on update", async () => {
            const created = await TheatreSeatModel.create(seat({theatre: otherTheatre})).catch(e => e);
            expect(created).toBeInstanceOf(ValidationError);
            expect(created.errors[0].message).toBe("Screen does not belong to this theatre.");

            const doc = await TheatreSeatModel.create(seat());
            doc.theatre = otherTheatre;
            await expect(doc.save()).rejects.toBeInstanceOf(ValidationError);
        });
    });

    describe("screen capacity", () => {
        const aisle = (x: number) => seat({
            layoutType: "AISLE", x, seatNumber: undefined, seatType: undefined,
            isAvailable: undefined, priceMultiplier: undefined,
        });

        it("refuses a seat past the screen's capacity, but not aisles", async () => {
            await TheatreSeatModel.create(seat({seatNumber: 1, x: 1}));
            await TheatreSeatModel.create(seat({seatNumber: 2, x: 2}));
            await expect(TheatreSeatModel.create(aisle(3))).resolves.toBeDefined();

            const error = await TheatreSeatModel.create(seat({seatNumber: 3, x: 4})).catch(e => e);
            expect(error).toBeInstanceOf(ValidationError);
            expect(error.errors[0]).toMatchObject({path: ["screen"]});
            expect(error.errors[0].message).toContain("2 of 2");
        });

        it("counts an aisle turned into a seat, and lets a full screen's seats be edited", async () => {
            const first = await TheatreSeatModel.create(seat({seatNumber: 1, x: 1}));
            await TheatreSeatModel.create(seat({seatNumber: 2, x: 2}));
            const gap = await TheatreSeatModel.create(aisle(3));

            first.priceMultiplier = 2;
            await expect(first.save()).resolves.toBeDefined();

            gap.set({layoutType: "SEAT", seatNumber: 3, seatType: "REGULAR", isAvailable: true, priceMultiplier: 1});
            await expect(gap.save()).rejects.toBeInstanceOf(ValidationError);
        });
    });
});
