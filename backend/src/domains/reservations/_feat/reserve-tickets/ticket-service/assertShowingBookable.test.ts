import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {BookingError} from "@/shared/_errors/reservations/BookingError";
import {
    assertShowingBookable,
    type BookableShowingFields,
    checkShowingBookable,
} from "@/domains/reservations/_feat/reserve-tickets/ticket-service/assertShowingBookable";

const now = new Date("2026-06-01T12:00:00Z");
const future = new Date("2026-06-01T18:00:00Z");
const past = new Date("2026-06-01T10:00:00Z");

const showing = (fields: Partial<BookableShowingFields> = {}): BookableShowingFields => ({
    status: "SCHEDULED",
    startTime: future,
    config: {isActive: true, canReserveSeats: false, isSpecialEvent: false},
    ...fields,
});

/** Runs the check and returns the booking error code it threw, or `null` if it passed. */
const codeOf = (fn: () => unknown) => {
    try {
        fn();
        return null;
    } catch (error) {
        if (error instanceof BookingError) return error.errorCode;
        throw error;
    }
};

describe("checkShowingBookable", () => {
    it("passes a scheduled, active showing that has not started", () => {
        expect(codeOf(() => checkShowingBookable(showing(), now))).toBeNull();
    });

    it.each([
        ["missing", null, "ERR_SHOWING_NOT_FOUND"],
        ["cancelled", showing({status: "CANCELLED"}), "ERR_SHOWING_CANCELLED"],
        ["sold out", showing({status: "SOLD_OUT"}), "ERR_SHOWING_SOLD_OUT"],
        ["running", showing({status: "RUNNING"}), "ERR_SHOWING_STARTED"],
        ["completed", showing({status: "COMPLETED"}), "ERR_SHOWING_STARTED"],
        ["scheduled but past its start", showing({startTime: past}), "ERR_SHOWING_STARTED"],
        ["starting right now", showing({startTime: now}), "ERR_SHOWING_STARTED"],
        ["inactive", showing({config: {isActive: false}}), "ERR_SHOWING_UNAVAILABLE"],
    ] as const)("refuses a showing that is %s", (_label, input, code) => {
        expect(codeOf(() => checkShowingBookable(input, now))).toBe(code);
    });

    it("says sold out rather than started for a sold-out showing past its start", () => {
        expect(codeOf(() => checkShowingBookable(showing({status: "SOLD_OUT", startTime: past}), now)))
            .toBe("ERR_SHOWING_SOLD_OUT");
    });
});

describe("assertShowingBookable", () => {
    let mongoServer: MongoMemoryServer;
    const db = () => mongoose.connection.db!;

    /** Inserted raw, to skip the showing save hooks (seat maps, queue jobs). */
    const addShowing = async (fields: object = {}) => {
        const _id = new Types.ObjectId();
        await db().collection("showings").insertOne({
            _id,
            slug: `showing-${_id}`,
            status: "SCHEDULED",
            startTime: new Date(Date.now() + 86_400_000),
            config: {isActive: true},
            isDeleted: false,
            deletedAt: null,
            ...fields,
        });
        return _id;
    };

    const codeFor = async (_id: Types.ObjectId) => {
        try {
            await assertShowingBookable(_id);
            return null;
        } catch (error) {
            if (error instanceof BookingError) return error.errorCode;
            throw error;
        }
    };

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        await db().dropDatabase();
    });

    it("passes a bookable showing", async () => {
        expect(await codeFor(await addShowing())).toBeNull();
    });

    it("treats a soft-deleted showing as not found", async () => {
        expect(await codeFor(await addShowing({isDeleted: true, deletedAt: new Date()}))).toBe("ERR_SHOWING_NOT_FOUND");
    });

    it("treats an unknown id as not found", async () => {
        expect(await codeFor(new Types.ObjectId())).toBe("ERR_SHOWING_NOT_FOUND");
    });

    it("refuses a showing whose start time has passed", async () => {
        expect(await codeFor(await addShowing({startTime: new Date(Date.now() - 60_000)}))).toBe("ERR_SHOWING_STARTED");
    });
});
