import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";

vi.mock("@/config/redis", () => ({redisConnection: {}}));
vi.mock("@/domains/reservations/_feat/reservation-queues/lifecycle/reservationLifecycleQueue", () => ({
    RESERVATION_LIFECYCLE_QUEUE_NAME: "reservation-lifecycle",
}));
vi.mock("@/domains/reservations/_feat/reservation-queues/cancellation/reservationCancellationQueue", () => ({
    RESERVATION_CANCELLATION_QUEUE_NAME: "reservation-cancellation",
}));
vi.mock("@/domains/reservations/_feat/reservation-queues/lifecycle/removeReservationLifecycleJob", () => ({
    removeReservationLifecycleJob: vi.fn(async () => undefined),
}));
vi.mock("@/domains/reservations/_feat/model-lifecycle/after-status-change", () => ({
    afterReservationStatusChange: vi.fn(async () => undefined),
}));
vi.mock("@/domains/reservations/_feat/socket-io", () => ({
    emitReservationStatusChanged: vi.fn(),
}));
vi.mock("@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob", () => ({
    removeShowingExpiryJob: vi.fn(async () => undefined),
}));

import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {ReservationModel} from "@/domains/reservations/_models/reservation/Reservation.model";
import {afterReservationStatusChange} from "@/domains/reservations/_feat/model-lifecycle/after-status-change";
import {emitReservationStatusChanged} from "@/domains/reservations/_feat/socket-io";
import {
    processReservationLifecycleJob
} from "@/domains/reservations/_feat/reservation-queues/lifecycle/processReservationLifecycleJob";
import {
    processReservationCancellationJob
} from "@/domains/reservations/_feat/reservation-queues/cancellation/processReservationCancellationJob";

const db = () => mongoose.connection.db!;
const hours = (n: number) => new Date(Date.now() + n * 3_600_000);

const reservationDoc = async (_id: Types.ObjectId) => db().collection("reservations").findOne({_id});

/** Makes the next `findById` return the reservation as it was, while the database already has `changes`. */
const readStaleThenChange = async (_id: Types.ObjectId, changes: object) => {
    const stale = await reservationDoc(_id);
    await db().collection("reservations").updateOne({_id}, {$set: changes});
    vi.spyOn(ReservationModel, "findById").mockResolvedValueOnce(ReservationModel.hydrate(stale!) as never);
};

describe("reservation job processors", () => {
    let mongo: MongoMemoryServer;
    let showing: Types.ObjectId;

    beforeAll(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });

    const addReservation = async (fields: object = {}) => {
        const _id = new Types.ObjectId();
        await db().collection("reservations").insertOne({
            _id, user: new Types.ObjectId(), showing, slug: `res-${_id}`, status: "RESERVED", expiresAt: hours(-1),
            isDeleted: false, deletedAt: null, ...fields,
        });
        return _id;
    };

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
        await db().collection("reservations").deleteMany({});
        await db().collection("showings").deleteMany({});
        showing = new Types.ObjectId();
        await db().collection("showings").insertOne({
            _id: showing, slug: `showing-${showing}`, status: "SCHEDULED", startTime: hours(2), endTime: hours(4),
            isDeleted: false, deletedAt: null,
        });
    });

    describe("processReservationLifecycleJob", () => {
        it("expires an overdue hold, then updates seats and clients", async () => {
            const _id = await addReservation();

            await processReservationLifecycleJob("payment_expiry", _id.toString());

            const doc = await reservationDoc(_id);
            expect(doc?.status).toBe("EXPIRED");
            expect(doc?.dateExpired).toBeInstanceOf(Date);
            expect(afterReservationStatusChange).toHaveBeenCalledOnce();
            expect(emitReservationStatusChanged).toHaveBeenCalledWith(expect.objectContaining({status: "EXPIRED"}));
        });

        it("leaves a hold that isn't due yet", async () => {
            const _id = await addReservation({expiresAt: hours(1)});

            await processReservationLifecycleJob("payment_expiry", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("RESERVED");
        });

        it("doesn't expire a hold that was paid after the job read it", async () => {
            const _id = await addReservation();
            await readStaleThenChange(_id, {status: "PAID"});

            await processReservationLifecycleJob("payment_expiry", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("PAID");
            expect(afterReservationStatusChange).not.toHaveBeenCalled();
            expect(emitReservationStatusChanged).not.toHaveBeenCalled();
        });

        it("doesn't expire a hold whose expiry was extended after the job read it", async () => {
            const _id = await addReservation();
            await readStaleThenChange(_id, {expiresAt: hours(1)});

            await processReservationLifecycleJob("payment_expiry", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("RESERVED");
        });

        it.each([
            ["showing_running", "RESERVED", "EXPIRED"],
            ["showing_running", "PAID", "RUNNING"],
            ["showing_completed", "RUNNING", "COMPLETED"],
        ] as const)("%s moves a %s reservation to %s, updating seats once", async (job, from, to) => {
            const _id = await addReservation({status: from});

            await processReservationLifecycleJob(job, _id.toString());

            expect((await reservationDoc(_id))?.status).toBe(to);
            expect(afterReservationStatusChange).toHaveBeenCalledOnce();
        });

        it("doesn't start a reservation that was cancelled after the job read it", async () => {
            const _id = await addReservation({status: "PAID"});
            await readStaleThenChange(_id, {status: "CANCELLED"});

            await processReservationLifecycleJob("showing_running", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("CANCELLED");
        });
    });

    describe("processReservationCancellationJob", () => {
        it.each(["RESERVED", "PAID"])("cancels a %s reservation", async (status) => {
            const _id = await addReservation({status});

            await processReservationCancellationJob("cancellation", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("CANCELLED");
            expect(afterReservationStatusChange).toHaveBeenCalledOnce();
            expect(emitReservationStatusChanged).toHaveBeenCalledWith(expect.objectContaining({status: "CANCELLED"}));
        });

        it("doesn't overwrite a status that changed after the job read it", async () => {
            const _id = await addReservation();
            await readStaleThenChange(_id, {status: "EXPIRED"});

            await processReservationCancellationJob("cancellation", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("EXPIRED");
            expect(afterReservationStatusChange).not.toHaveBeenCalled();
        });

        it("leaves finished reservations alone", async () => {
            const _id = await addReservation({status: "COMPLETED"});

            await processReservationCancellationJob("cancellation", _id.toString());

            expect((await reservationDoc(_id))?.status).toBe("COMPLETED");
        });
    });
});
