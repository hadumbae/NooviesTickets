import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import type {Request, Response} from "express";
import {isHttpError} from "http-errors";
import {ValidationError} from "@noovies-tickets/common";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import {ManualSeatMapCreateInputSchema} from "@/domains/seatmaps/_feat/validate-submit/SeatMapInputSchema";
import {updateSeatMap} from "@/domains/seatmaps/_feat/manage-seat-maps/updateSeatMap";
import {deleteSeatMap} from "@/domains/seatmaps/_feat/manage-seat-maps/deleteSeatMap";
import {toggleSeatMapAvailability} from "@/domains/seatmaps/_feat/manage-seat-maps/toggleSeatMapAvailability";
import {validateSeatMapSeat} from "@/domains/seatmaps/_feat/manage-seat-maps/validateSeatMapSeat";

const db = () => mongoose.connection.db!;

/** Seat maps, seats and showings go in raw, to skip their hooks. */
const addSeatMap = async (fields: Record<string, unknown> = {}) => {
    const _id = new Types.ObjectId();
    const doc = {
        _id, showing: new Types.ObjectId(), seat: new Types.ObjectId(),
        basePrice: 10, priceMultiplier: 1, status: "AVAILABLE", ...fields,
    };
    await db().collection("seatmaps").insertOne(doc);
    return doc;
};

const booked = () => ({status: "RESERVED", reservation: new Types.ObjectId()});
const statusOf = async (_id: Types.ObjectId) => (await SeatMapModel.findById(_id).lean())?.status;

/** Runs the call and returns the error it threw, or `null`. */
const failure = (run: () => Promise<unknown>) => run().then(() => null, (error: unknown) => error);
const httpStatus = (error: unknown) => (isHttpError(error) ? error.status : (error as ValidationError)?.statusCode);

describe("admin seat map routes", () => {
    let mongo: MongoMemoryServer;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    beforeEach(async () => {
        await Promise.all(["seatmaps", "showings", "theatreseats"].map((name) => db().collection(name).deleteMany({})));
    });

    describe("updateSeatMap", () => {
        const input = (seatMap: Awaited<ReturnType<typeof addSeatMap>>, fields: Record<string, unknown> = {}) => ({
            seat: seatMap.seat, showing: seatMap.showing, basePrice: 10, priceMultiplier: 1,
            status: seatMap.status, ...fields,
        }) as Parameters<typeof updateSeatMap>[0]["data"];

        it("changes prices and switches an unbooked seat off", async () => {
            const seatMap = await addSeatMap();

            await updateSeatMap({_id: seatMap._id, data: input(seatMap, {basePrice: 14, status: "UNAVAILABLE"})});

            expect(await SeatMapModel.findById(seatMap._id).lean()).toMatchObject({basePrice: 14, status: "UNAVAILABLE"});
        });

        it("lets a booked seat's prices change while its status stays", async () => {
            const booking = booked();
            const seatMap = await addSeatMap(booking);

            await updateSeatMap({_id: seatMap._id, data: input(seatMap, {overridePrice: 20})});

            expect(await SeatMapModel.findById(seatMap._id).lean())
                .toMatchObject({overridePrice: 20, status: "RESERVED", reservation: booking.reservation});
        });

        it("clears the override price", async () => {
            const seatMap = await addSeatMap({overridePrice: 20});

            await updateSeatMap({_id: seatMap._id, data: input(seatMap), unset: {overridePrice: 1}});

            expect((await SeatMapModel.findById(seatMap._id).lean())?.overridePrice).toBeUndefined();
        });

        it.each(["UNAVAILABLE", "AVAILABLE"])("refuses to set a booked seat %s, and leaves it booked", async (status) => {
            const seatMap = await addSeatMap(booked());

            expect(httpStatus(await failure(() => updateSeatMap({_id: seatMap._id, data: input(seatMap, {status})})))).toBe(409);
            expect(await statusOf(seatMap._id)).toBe("RESERVED");
        });

        it.each([
            ["seat", {seat: new Types.ObjectId()}],
            ["showing", {showing: new Types.ObjectId()}],
            ["status", {status: "SOLD"}],
        ])("refuses a changed %s with a 422 on that field", async (path, fields) => {
            const seatMap = await addSeatMap();

            const error = await failure(() => updateSeatMap({_id: seatMap._id, data: input(seatMap, fields)})) as ValidationError;

            expect(error).toBeInstanceOf(ValidationError);
            expect(error.errors[0].path).toEqual([path]);
            expect(await statusOf(seatMap._id)).toBe("AVAILABLE");
        });

        it("404s a missing seat map", async () => {
            const seatMap = await addSeatMap();
            await db().collection("seatmaps").deleteMany({});

            expect(httpStatus(await failure(() => updateSeatMap({_id: seatMap._id, data: input(seatMap)})))).toBe(404);
        });
    });

    describe("deleteSeatMap", () => {
        it("deletes an unbooked seat map", async () => {
            const seatMap = await addSeatMap({status: "UNAVAILABLE"});

            await deleteSeatMap(seatMap._id);

            expect(await SeatMapModel.exists({_id: seatMap._id})).toBeNull();
        });

        it.each(["RESERVED", "SOLD"])("refuses a %s seat map and keeps it", async (status) => {
            const seatMap = await addSeatMap({...booked(), status});

            expect(httpStatus(await failure(() => deleteSeatMap(seatMap._id)))).toBe(409);
            expect(await SeatMapModel.exists({_id: seatMap._id})).not.toBeNull();
        });

        it("404s a missing seat map", async () => {
            expect(httpStatus(await failure(() => deleteSeatMap(new Types.ObjectId())))).toBe(404);
        });
    });

    describe("toggleSeatMapAvailability", () => {
        it("flips available and unavailable", async () => {
            const seatMap = await addSeatMap();

            expect((await toggleSeatMapAvailability({_id: seatMap._id})).status).toBe("UNAVAILABLE");
            expect((await toggleSeatMapAvailability({_id: seatMap._id})).status).toBe("AVAILABLE");
        });

        it("refuses a booked seat and leaves it booked", async () => {
            const seatMap = await addSeatMap(booked());

            expect(httpStatus(await failure(() => toggleSeatMapAvailability({_id: seatMap._id})))).toBe(409);
            expect(await statusOf(seatMap._id)).toBe("RESERVED");
        });

        it("404s a missing seat map", async () => {
            expect(httpStatus(await failure(() => toggleSeatMapAvailability({_id: new Types.ObjectId()})))).toBe(404);
        });
    });

    describe("validateSeatMapSeat", () => {
        const screen = new Types.ObjectId();

        const run = async (layoutType: string, seatScreen: Types.ObjectId) => {
            const showing = new Types.ObjectId();
            const seat = new Types.ObjectId();
            await db().collection("showings").insertOne({_id: showing, screen, isDeleted: false});
            await db().collection("theatreseats").insertOne({_id: seat, screen: seatScreen, layoutType});

            const next = vi.fn();
            await validateSeatMapSeat({validatedBody: {seat, showing}} as unknown as Request, {} as Response, next);
            return next.mock.calls[0];
        };

        it("passes a seat on the showing's screen", async () => {
            expect(await run("SEAT", screen)).toEqual([]);
        });

        it.each([
            ["an aisle", "AISLE", screen, "Only seats can have seat maps, not aisles or stairs."],
            ["a stair", "STAIR", screen, "Only seats can have seat maps, not aisles or stairs."],
            ["a seat on another screen", "SEAT", new Types.ObjectId(), "This seat isn't on the showing's screen."],
        ])("refuses %s", async (_label, layoutType, seatScreen, message) => {
            const [error] = await run(layoutType, seatScreen as Types.ObjectId);

            expect(error).toBeInstanceOf(ValidationError);
            expect((error as ValidationError).errors).toEqual([{code: "custom", message, path: ["seat"]}]);
        });
    });

    describe("ManualSeatMapCreateInputSchema", () => {
        const base = {seat: new Types.ObjectId(), showing: new Types.ObjectId(), basePrice: 10, priceMultiplier: 1};

        it.each(["AVAILABLE", "UNAVAILABLE"])("accepts %s", (status) => {
            expect(ManualSeatMapCreateInputSchema.safeParse({...base, status}).success).toBe(true);
        });

        it.each(["RESERVED", "SOLD", "PENDING"])("refuses %s", (status) => {
            const result = ManualSeatMapCreateInputSchema.safeParse({...base, status});

            expect(result.success).toBe(false);
            expect(result.error?.issues[0].message).toBe("Only AVAILABLE or UNAVAILABLE can be set.");
        });
    });
});
