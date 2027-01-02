import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";

vi.mock("@/domains/showings/_feat/showing-redis/service/addShowingExpiryJob", () => ({
    addShowingExpiryJob: vi.fn(async () => undefined),
}));
vi.mock("@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob", () => ({
    removeShowingExpiryJob: vi.fn(async () => undefined),
}));
vi.mock("@/domains/reservations/_feat/showing-lifecycle/setReservationRunningJob", () => ({
    setReservationRunningJob: vi.fn(async () => undefined),
}));
vi.mock("@/domains/reservations/_feat/showing-lifecycle/setReservationCompletedJob", () => ({
    setReservationCompletedJob: vi.fn(async () => undefined),
}));

import {addShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/addShowingExpiryJob";
import {removeShowingExpiryJob} from "@/domains/showings/_feat/showing-redis/service/removeShowingExpiryJob";
import {setReservationRunningJob} from "@/domains/reservations/_feat/showing-lifecycle/setReservationRunningJob";
import {setReservationCompletedJob} from "@/domains/reservations/_feat/showing-lifecycle/setReservationCompletedJob";
import {syncShowingJobs} from "@/domains/showings/_feat/showing-redis/service/syncShowingJobs";

const startTime = new Date("2030-05-01T18:00:00Z");
const endTime = new Date("2030-05-01T20:00:00Z");

/** Showings go in raw, so no save hooks run; the function only reads them. */
const addShowing = async (status: string) => {
    const _id = new Types.ObjectId();
    await mongoose.connection.db!.collection("showings").insertOne({
        _id, status, startTime, endTime, slug: `showing-${_id}`, isDeleted: false, deletedAt: null,
    });
    return _id;
};

describe("syncShowingJobs", () => {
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
        vi.clearAllMocks();
        await mongoose.connection.db!.dropDatabase();
    });

    it.each(["SCHEDULED", "SOLD_OUT"])("moves every job of a %s showing to its stored times", async (status) => {
        const _id = await addShowing(status);

        await syncShowingJobs(_id);

        expect(removeShowingExpiryJob).toHaveBeenCalledWith({_id, job: "start"});
        expect(removeShowingExpiryJob).toHaveBeenCalledWith({_id, job: "complete"});
        expect(addShowingExpiryJob).toHaveBeenCalledWith({_id, job: "start", time: startTime});
        expect(addShowingExpiryJob).toHaveBeenCalledWith({_id, job: "complete", time: endTime});
        expect(setReservationRunningJob).toHaveBeenCalledWith({_id, time: startTime});
        expect(setReservationCompletedJob).toHaveBeenCalledWith({_id, time: endTime});
    });

    it("removes each old job before adding the new one", async () => {
        const _id = await addShowing("SCHEDULED");

        await syncShowingJobs(_id);

        const removeOrder = vi.mocked(removeShowingExpiryJob).mock.invocationCallOrder;
        const addOrder = vi.mocked(addShowingExpiryJob).mock.invocationCallOrder;
        expect(removeOrder[0]).toBeLessThan(addOrder[0]);
        expect(removeOrder[1]).toBeLessThan(addOrder[1]);
    });

    it("only moves the complete jobs of a RUNNING showing", async () => {
        const _id = await addShowing("RUNNING");

        await syncShowingJobs(_id);

        expect(addShowingExpiryJob).toHaveBeenCalledTimes(1);
        expect(addShowingExpiryJob).toHaveBeenCalledWith({_id, job: "complete", time: endTime});
        expect(removeShowingExpiryJob).toHaveBeenCalledWith({_id, job: "complete"});
        expect(setReservationCompletedJob).toHaveBeenCalledWith({_id, time: endTime});
        expect(setReservationRunningJob).not.toHaveBeenCalled();
    });

    it.each(["CANCELLED", "COMPLETED"])("leaves a %s showing's jobs alone", async (status) => {
        const _id = await addShowing(status);

        await syncShowingJobs(_id);

        expect(addShowingExpiryJob).not.toHaveBeenCalled();
        expect(removeShowingExpiryJob).not.toHaveBeenCalled();
        expect(setReservationRunningJob).not.toHaveBeenCalled();
        expect(setReservationCompletedJob).not.toHaveBeenCalled();
    });

    it("throws a 404 for a missing showing", async () => {
        await expect(syncShowingJobs(new Types.ObjectId())).rejects.toMatchObject({status: 404});
        expect(addShowingExpiryJob).not.toHaveBeenCalled();
    });
});
