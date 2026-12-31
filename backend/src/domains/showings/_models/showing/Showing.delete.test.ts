import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";

vi.mock("@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob", () => ({
    removeShowingExpiryJob: vi.fn(async () => undefined),
}));

import {removeShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob";
import {TheatreModel} from "@/domains/theatres/_models/theatre/Theatre.model";
import {TheatreScreenModel} from "@/domains/theatre-screens/_models/theatre-screen/TheatreScreen.model";
import {ShowingModel} from "@/domains/showings/_models/showing/Showing.model";
import "@/domains/reservations/_models/reservation/Reservation.model";

const location = {city: "Berlin", country: "DE", timezone: "Europe/Berlin"};
const db = () => mongoose.connection.db!;

/** Showings, seat maps and reservations go in raw, to skip their save hooks (seat map building, queue jobs). */
const addShowing = async (theatre: Types.ObjectId, screen: Types.ObjectId, seatMaps = 2) => {
    const _id = new Types.ObjectId();
    // Slugs are unique, so each raw showing needs its own once the index exists.
    await db().collection("showings").insertOne({_id, theatre, screen, slug: `showing-${_id}`, isDeleted: false, deletedAt: null});
    await db().collection("seatmaps").insertMany(
        Array.from({length: seatMaps}, () => ({showing: _id, seat: new Types.ObjectId()})),
    );
    return _id;
};

const addReservation = (showing: Types.ObjectId, status: string) =>
    db().collection("reservations").insertOne({showing, status});

const count = (collection: string, filter: object = {}) => db().collection(collection).countDocuments(filter);

describe("Showing delete cascade and live-reservation guard", () => {
    let mongoServer: MongoMemoryServer;
    let theatre: Types.ObjectId;
    let screen: Types.ObjectId;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        vi.mocked(removeShowingExpiryJob).mockClear();
        await db().dropDatabase();
        theatre = (await TheatreModel.create({name: "Nordlicht", location}))._id;
        screen = (await TheatreScreenModel.create({name: "A", capacity: 10, theatre, screenType: "2D"}))._id;
    });

    it("removes the seat maps and queue jobs of showings deleted by a screen delete", async () => {
        const a = await addShowing(theatre, screen);
        const b = await addShowing(theatre, screen);
        await addReservation(a, "COMPLETED");

        await (await TheatreScreenModel.findById(screen))!.deleteOne();

        expect(await count("showings")).toBe(0);
        expect(await count("seatmaps")).toBe(0);

        const cleared = vi.mocked(removeShowingExpiryJob).mock.calls.map(([{_id, job}]) => `${_id}-${job}`);
        expect(cleared).toEqual(expect.arrayContaining([`${a}-start`, `${a}-complete`, `${b}-start`, `${b}-complete`]));
    });

    it("removes seat maps when a theatre delete cascades by theatre", async () => {
        await addShowing(theatre, screen);

        await (await TheatreModel.findById(theatre))!.deleteOne();

        expect(await count("theatrescreens")).toBe(0);
        expect(await count("showings")).toBe(0);
        expect(await count("seatmaps")).toBe(0);
    });

    it.each(["RESERVED", "PAID", "RUNNING"])("refuses deleting a theatre with a %s reservation, before deleting anything", async (status) => {
        const showing = await addShowing(theatre, screen);
        await addReservation(showing, status);

        const doc = await TheatreModel.findById(theatre);
        await expect(doc!.deleteOne()).rejects.toMatchObject({status: 409});

        expect(await count("theatres", {_id: theatre})).toBe(1);
        expect(await count("theatrescreens")).toBe(1);
        expect(await count("showings")).toBe(1);
        expect(await count("seatmaps")).toBe(2);
    });

    it("refuses deleting a screen or showing with live reservations", async () => {
        const showing = await addShowing(theatre, screen);
        await addReservation(showing, "PAID");

        await expect((await TheatreScreenModel.findById(screen))!.deleteOne()).rejects.toMatchObject({status: 409});
        await expect(ShowingModel.deleteOne({_id: showing})).rejects.toMatchObject({status: 409});

        expect(await count("theatrescreens")).toBe(1);
        expect(await count("showings")).toBe(1);
    });

    it("lets finished reservations through and keeps them", async () => {
        const showing = await addShowing(theatre, screen);
        await addReservation(showing, "COMPLETED");
        await addReservation(showing, "CANCELLED");

        await ShowingModel.deleteMany({_id: showing});

        expect(await count("showings")).toBe(0);
        expect(await count("seatmaps")).toBe(0);
        expect(await count("reservations")).toBe(2);
    });

    it("only cleans up the showing a query deleteOne actually removed", async () => {
        await addShowing(theatre, screen);
        await addShowing(theatre, screen);

        await ShowingModel.deleteOne({screen});

        expect(await count("showings")).toBe(1);
        expect(await count("seatmaps")).toBe(2);
    });
});
