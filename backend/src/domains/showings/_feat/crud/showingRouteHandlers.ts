/**
 * @fileoverview Showing create and update handlers for the CRUD routes, in place of the generic ones.
 *
 * They write the showing like the generic handlers do, then build what depends on it: its seat maps on create,
 * and the queue jobs that move it and its reservations through their lifecycle.
 */

import type {Request, Response} from "express";
import type {Types} from "mongoose";
import createHttpError from "http-errors";
import type {CRUDControllerHandler} from "@/shared/_feat/generic-crud/types";
import {createDocument, updateDocument} from "@/shared/_feat/generic-crud/path-handlers";
import type {IDRouteConfig} from "@/shared/_schema/route-config";
import populateQuery from "@/shared/_utils/mongoose/populateQuery";
import {fetchRequestOptions} from "@/shared/_feat/fetch-request-options/utils";
import type {ShowingSchemaFields} from "@/domains/showings/_models/showing/Showing.types";
import {createShowingSeatMap} from "@/domains/seatmaps/_feat/manage-showing-seat-maps";
import {syncShowingJobs} from "@/domains/showings/_feat/showing-redis/service/syncShowingJobs";

/**
 * Runs {@link syncShowingJobs}. A failure becomes a 500 saying the showing itself was saved; saving the
 * showing again retries the jobs, since every update resyncs them.
 */
async function syncJobsAfterSave(_id: Types.ObjectId, saved: "created" | "updated"): Promise<void> {
    try {
        await syncShowingJobs(_id);
    } catch (error: unknown) {
        console.error("Showing Queue Error: ", error instanceof Error ? error.message : error);
        throw createHttpError(500, `Showing ${saved}, but its queue jobs failed to update. Save it again to retry.`);
    }
}

/** POST handler: creates the showing, builds its seat maps and schedules its jobs, then returns it. */
export const createShowingHandler: CRUDControllerHandler<ShowingSchemaFields> = (
    {model, populatePaths, onDuplicateIndex, deriveData},
) => async (req: Request, res: Response) => {
    const {_id} = await createDocument({model, data: req.validatedBody, onDuplicateIndex, deriveData});

    await createShowingSeatMap({showingID: _id});
    await syncJobsAfterSave(_id, "created");

    const item = await populateQuery({
        query: model.findById(_id),
        config: {...fetchRequestOptions(req), populatePaths},
    }).orFail();

    return res.status(200).json(item);
};

/**
 * PATCH handler: updates the showing, resyncs its jobs, then returns it.
 *
 * The jobs are resynced on every update, not only when the times change. Edits are rare, and this also
 * repairs jobs that are missing or were left behind by an earlier failure.
 */
export const updateShowingHandler: CRUDControllerHandler<ShowingSchemaFields> = (
    {model, populatePaths, onDuplicateIndex},
) => async (req: Request, res: Response) => {
    const {_id} = req.parsedConfig as IDRouteConfig;

    await updateDocument({model, _id, data: req.validatedBody, unset: req.unsetFields, onDuplicateIndex});
    await syncJobsAfterSave(_id, "updated");

    const item = await populateQuery({
        query: model.findById(_id),
        config: {...fetchRequestOptions(req), populatePaths},
    }).orFail();

    return res.status(200).json(item);
};
