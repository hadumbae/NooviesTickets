/**
 * @fileoverview Seat map update and delete handlers for the CRUD routes, in place of the generic ones.
 *
 * The generic handlers read, then write, so a seat booked in between could be switched off or deleted.
 * These run the guarded writes in `updateSeatMap` and `deleteSeatMap` instead.
 */

import type {Request, Response} from "express";
import type {CRUDControllerHandler} from "@/shared/_feat/generic-crud/types";
import type {IDRouteConfig} from "@/shared/_schema/route-config";
import populateQuery from "@/shared/_utils/mongoose/populateQuery";
import {fetchRequestOptions} from "@/shared/_feat/fetch-request-options/utils";
import type {SeatMapSchemaFields} from "@/domains/seatmaps/_models/seat-map/SeatMap.types";
import {updateSeatMap} from "@/domains/seatmaps/_feat/manage-seat-maps/updateSeatMap";
import {deleteSeatMap} from "@/domains/seatmaps/_feat/manage-seat-maps/deleteSeatMap";

/** PATCH handler: runs {@link updateSeatMap}, then returns the seat map like the generic update does. */
export const updateSeatMapHandler: CRUDControllerHandler<SeatMapSchemaFields> = ({model, populatePaths}) =>
    async (req: Request, res: Response) => {
        const {_id} = req.parsedConfig as IDRouteConfig;

        await updateSeatMap({_id, data: req.validatedBody, unset: req.unsetFields});

        const item = await populateQuery({
            query: model.findById(_id),
            config: {...fetchRequestOptions(req), populatePaths},
        }).orFail();

        return res.status(200).json(item);
    };

/** DELETE handler: runs {@link deleteSeatMap}. */
export const deleteSeatMapHandler: CRUDControllerHandler<SeatMapSchemaFields> = () =>
    async (req: Request, res: Response) => {
        const {_id} = req.parsedConfig as IDRouteConfig;

        await deleteSeatMap(_id);

        return res.status(200).json({message: "Deleted."});
    };
