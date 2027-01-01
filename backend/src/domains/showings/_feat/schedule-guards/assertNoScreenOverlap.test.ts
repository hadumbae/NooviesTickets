import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import type {Request, Response} from "express";
import {ValidationError} from "@noovies-tickets/common";
import {assertNoScreenOverlap} from "@/domains/showings/_feat/schedule-guards/assertNoScreenOverlap";
import {validateNoScreenOverlap} from "@/domains/showings/_feat/schedule-guards/validateNoScreenOverlap";

const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);

/** Showings go in raw, to skip their save hooks (seat map building, queue jobs). */
const addShowing = async (screen: Types.ObjectId, start: string, end: string, fields: Record<string, unknown> = {}) => {
    const _id = new Types.ObjectId();
    await mongoose.connection.db!.collection("showings").insertOne({
        _id, screen, slug: `showing-${_id}`, startTime: at(start), endTime: at(end), timezone: "Europe/Berlin",
        status: "SCHEDULED", isDeleted: false, deletedAt: null, ...fields,
    });
    return _id;
};

/** Runs the check and returns the error it threw, or `null` if the slot is free. */
const check = (screen: Types.ObjectId, start: string, end: string, excludeID?: Types.ObjectId) =>
    assertNoScreenOverlap({screen, startTime: at(start), endTime: at(end), excludeID})
        .then(() => null, (error: unknown) => error);

describe("assertNoScreenOverlap", () => {
    let mongo: MongoMemoryServer;
    let screen: Types.ObjectId;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    beforeEach(async () => {
        await mongoose.connection.db!.collection("showings").deleteMany({});
        screen = new Types.ObjectId();
        await addShowing(screen, "14:00", "16:00");
    });

    it.each([
        ["starts during it", "15:00", "17:00"],
        ["ends during it", "13:00", "15:00"],
        ["sits inside it", "14:30", "15:30"],
        ["covers it", "13:00", "17:00"],
        ["has the same times", "14:00", "16:00"],
    ])("refuses a showing that %s", async (_label, start, end) => {
        expect(await check(screen, start, end)).toBeInstanceOf(ValidationError);
    });

    it.each([
        ["ends as it starts", "12:00", "14:00"],
        ["starts as it ends", "16:00", "18:00"],
    ])("allows a showing that %s", async (_label, start, end) => {
        expect(await check(screen, start, end)).toBeNull();
    });

    it("puts the error on the time fields, with the clash's times in its timezone", async () => {
        const error = await check(screen, "15:00", "17:00") as ValidationError;
        const message = "Overlaps another showing on this screen (1 Mar 2027, 15:00 to 1 Mar 2027, 17:00).";

        expect(error.statusCode).toBe(422);
        expect(error.errorCode).toBe("ERR_REQUEST_VALIDATION");
        expect(error.message).toBe(message);
        expect(error.errors).toEqual([
            {code: "custom", message, path: ["startAtTime"]},
            {code: "custom", message, path: ["endAtTime"]},
        ]);
    });

    it("ignores other screens, and cancelled or deleted showings", async () => {
        const other = new Types.ObjectId();
        await addShowing(other, "09:00", "11:00", {status: "CANCELLED"});
        await addShowing(other, "09:00", "11:00", {isDeleted: true, deletedAt: new Date()});

        expect(await check(new Types.ObjectId(), "15:00", "17:00")).toBeNull();
        expect(await check(other, "09:30", "10:30")).toBeNull();
    });

    it("doesn't let an edited showing clash with itself", async () => {
        const edited = await addShowing(screen, "18:00", "20:00");

        expect(await check(screen, "18:30", "20:30", edited)).toBeNull();
        expect(await check(screen, "15:30", "18:30", edited)).toBeInstanceOf(ValidationError);
    });

    describe("validateNoScreenOverlap", () => {
        const run = async (body: object, parsedConfig?: {_id: Types.ObjectId}) => {
            const next = vi.fn();
            await validateNoScreenOverlap({validatedBody: body, parsedConfig} as unknown as Request, {} as Response, next);
            return next.mock.calls[0];
        };

        it("passes a free slot on", async () => {
            expect(await run({screen, startTime: at("16:00"), endTime: at("18:00")})).toEqual([]);
        });

        it("hands a clash to the error handler", async () => {
            const [error] = await run({screen, startTime: at("15:00"), endTime: at("17:00")});
            expect(error).toBeInstanceOf(ValidationError);
        });

        it("leaves the showing in the route out of the check", async () => {
            const edited = await addShowing(screen, "18:00", "20:00");

            expect(await run({screen, startTime: at("19:00"), endTime: at("21:00")}, {_id: edited})).toEqual([]);
        });
    });
});
