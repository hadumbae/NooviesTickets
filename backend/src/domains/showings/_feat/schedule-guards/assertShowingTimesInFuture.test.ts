import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import type {Request, Response} from "express";
import {ValidationError} from "@noovies-tickets/common";
import {assertShowingTimesInFuture} from "@/domains/showings/_feat/schedule-guards/assertShowingTimesInFuture";
import {validateShowingTimesInFuture} from "@/domains/showings/_feat/schedule-guards/validateShowingTimesInFuture";

const now = new Date("2027-03-01T12:00:00Z");
const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);

/** Runs the check at `now` and returns the error it threw, or `null` if it passed. */
const check = (start: string, end: string, current?: {start: string; end: string}) => {
    try {
        assertShowingTimesInFuture({
            startTime: at(start),
            endTime: at(end),
            current: current && {startTime: at(current.start), endTime: at(current.end)},
            now,
        });
        return null;
    } catch (error: unknown) {
        return error;
    }
};

const paths = (error: unknown) => (error as ValidationError).errors?.map(({path}) => path[0]);

describe("assertShowingTimesInFuture", () => {
    describe("on create", () => {
        it("allows times in the future", () => {
            expect(check("13:00", "15:00")).toBeNull();
        });

        it("refuses a start time that has passed or is now, on the start fields", () => {
            expect(paths(check("11:00", "13:00"))).toEqual(["startAtDate", "startAtTime"]);
            expect(paths(check("12:00", "13:00"))).toEqual(["startAtDate", "startAtTime"]);
        });

        it("refuses both times when both have passed", () => {
            const error = check("09:00", "11:00") as ValidationError;

            expect(error).toBeInstanceOf(ValidationError);
            expect(error.statusCode).toBe(422);
            expect(error.message).toBe("Start time must be in the future.");
            expect(paths(error)).toEqual(["startAtDate", "startAtTime", "endAtDate", "endAtTime"]);
        });
    });

    describe("on edit", () => {
        it("allows unchanged past times, so other details can still be edited", () => {
            expect(check("09:00", "11:00", {start: "09:00", end: "11:00"})).toBeNull();
        });

        it("allows a running showing's end to move later", () => {
            expect(check("11:00", "14:00", {start: "11:00", end: "13:00"})).toBeNull();
        });

        it("refuses moving the start into the past", () => {
            expect(paths(check("11:00", "15:00", {start: "13:00", end: "15:00"}))).toEqual(["startAtDate", "startAtTime"]);
        });

        it("refuses moving the end into the past", () => {
            expect(paths(check("10:00", "11:30", {start: "10:00", end: "13:00"}))).toEqual(["endAtDate", "endAtTime"]);
        });
    });

    describe("validateShowingTimesInFuture", () => {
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
            await mongoose.connection.db!.collection("showings").deleteMany({});
        });

        const future = (hours: number) => new Date(Date.now() + hours * 3_600_000);

        /** Showings go in raw, to skip their save hooks. */
        const addShowing = async (startTime: Date, endTime: Date) => {
            const _id = new Types.ObjectId();
            await mongoose.connection.db!.collection("showings").insertOne({
                _id, slug: `showing-${_id}`, startTime, endTime, status: "COMPLETED", isDeleted: false, deletedAt: null,
            });
            return _id;
        };

        const run = async (body: object, parsedConfig?: {_id: Types.ObjectId}) => {
            const next = vi.fn();
            await validateShowingTimesInFuture({validatedBody: body, parsedConfig} as unknown as Request, {} as Response, next);
            return next.mock.calls[0];
        };

        it("passes future times on create", async () => {
            expect(await run({startTime: future(1), endTime: future(3)})).toEqual([]);
        });

        it("hands past times on create to the error handler", async () => {
            const [error] = await run({startTime: future(-3), endTime: future(-1)});
            expect(error).toBeInstanceOf(ValidationError);
        });

        it("compares an edit with the stored times", async () => {
            const startTime = future(-3);
            const endTime = future(-1);
            const _id = await addShowing(startTime, endTime);

            expect(await run({startTime, endTime}, {_id})).toEqual([]);

            const [error] = await run({startTime: future(-5), endTime}, {_id});
            expect(error).toBeInstanceOf(ValidationError);
        });

        it("gives a 404 for a missing showing", async () => {
            const [error] = await run({startTime: future(1), endTime: future(3)}, {_id: new Types.ObjectId()});
            expect((error as {status?: number}).status).toBe(404);
        });
    });
});
