import {beforeEach, describe, expect, it, vi} from "vitest";
import {Types} from "mongoose";
import type {Request, Response} from "express";

vi.mock("@/shared/_feat/generic-crud/path-handlers", () => ({
    createDocument: vi.fn(),
    updateDocument: vi.fn(async () => undefined),
}));
vi.mock("@/shared/_utils/mongoose/populateQuery", () => ({
    default: vi.fn(() => ({orFail: async () => ({populated: true})})),
}));
vi.mock("@/domains/seatmaps/_feat/manage-showing-seat-maps", () => ({
    createShowingSeatMap: vi.fn(async () => undefined),
}));
vi.mock("@/domains/showings/_feat/showing-redis/service/syncShowingJobs", () => ({
    syncShowingJobs: vi.fn(async () => undefined),
}));

import {createDocument, updateDocument} from "@/shared/_feat/generic-crud/path-handlers";
import {createShowingSeatMap} from "@/domains/seatmaps/_feat/manage-showing-seat-maps";
import {syncShowingJobs} from "@/domains/showings/_feat/showing-redis/service/syncShowingJobs";
import populateQuery from "@/shared/_utils/mongoose/populateQuery";
import {createShowingHandler, updateShowingHandler} from "@/domains/showings/_feat/crud/showingRouteHandlers";

const model = {findById: vi.fn()} as any;
const body = {startTime: new Date()};

const response = () => {
    const res = {status: vi.fn(), json: vi.fn()};
    res.status.mockReturnValue(res);
    return res as unknown as Response & typeof res;
};

const request = (extra: object = {}) =>
    ({validatedBody: body, query: {}, ...extra}) as unknown as Request;

describe("showing route handlers", () => {
    const _id = new Types.ObjectId();

    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(createDocument).mockResolvedValue({_id} as any);
    });

    describe("createShowingHandler", () => {
        it("creates the showing, then its seat maps, then its jobs, then reads it back", async () => {
            const res = response();

            await createShowingHandler({model})(request(), res);

            expect(createDocument).toHaveBeenCalledWith(expect.objectContaining({model, data: body}));
            expect(createShowingSeatMap).toHaveBeenCalledWith({showingID: _id});
            expect(syncShowingJobs).toHaveBeenCalledWith(_id);

            const [created] = vi.mocked(createDocument).mock.invocationCallOrder;
            const [seatMaps] = vi.mocked(createShowingSeatMap).mock.invocationCallOrder;
            const [jobs] = vi.mocked(syncShowingJobs).mock.invocationCallOrder;
            const [read] = vi.mocked(populateQuery).mock.invocationCallOrder;
            expect(created).toBeLessThan(seatMaps);
            expect(seatMaps).toBeLessThan(jobs);
            expect(jobs).toBeLessThan(read);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({populated: true});
        });

        it("reports a 500 that says the showing was created when the jobs fail", async () => {
            vi.mocked(syncShowingJobs).mockRejectedValueOnce(new Error("Redis down"));
            vi.spyOn(console, "error").mockImplementationOnce(() => undefined);

            await expect(createShowingHandler({model})(request(), response()))
                .rejects.toMatchObject({status: 500, message: expect.stringContaining("Showing created")});
        });
    });

    describe("updateShowingHandler", () => {
        it("updates the showing, resyncs its jobs, then reads it back", async () => {
            const res = response();
            const unsetFields = {overridePrice: 1};

            await updateShowingHandler({model})(request({parsedConfig: {_id}, unsetFields}), res);

            expect(updateDocument).toHaveBeenCalledWith(
                expect.objectContaining({model, _id, data: body, unset: unsetFields}),
            );
            expect(syncShowingJobs).toHaveBeenCalledWith(_id);

            const [updated] = vi.mocked(updateDocument).mock.invocationCallOrder;
            const [jobs] = vi.mocked(syncShowingJobs).mock.invocationCallOrder;
            expect(updated).toBeLessThan(jobs);
            expect(res.json).toHaveBeenCalledWith({populated: true});
        });

        it("doesn't touch the jobs when the update fails", async () => {
            vi.mocked(updateDocument).mockRejectedValueOnce(new Error("Validation failed"));

            await expect(updateShowingHandler({model})(request({parsedConfig: {_id}}), response()))
                .rejects.toThrow("Validation failed");
            expect(syncShowingJobs).not.toHaveBeenCalled();
        });

        it("reports a 500 that says the showing was updated when the jobs fail", async () => {
            vi.mocked(syncShowingJobs).mockRejectedValueOnce(new Error("Redis down"));
            vi.spyOn(console, "error").mockImplementationOnce(() => undefined);

            await expect(updateShowingHandler({model})(request({parsedConfig: {_id}}), response()))
                .rejects.toMatchObject({status: 500, message: expect.stringContaining("Showing updated")});
        });
    });
});
