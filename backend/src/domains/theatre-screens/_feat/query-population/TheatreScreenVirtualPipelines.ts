/**
 * @file Aggregation pipelines for screen virtual fields.
 * @filename TheatreScreenVirtualPipelines.ts
 */


import type {VirtualPipelineStages} from "@/shared/_types";
import {FutureShowingMatchStage} from "@/domains/showings/_feat/future-showings/FutureShowingFilters";

/**
 * Computes derived screen metrics from related collections.
 *
 * Adds:
 * - `seatCount`
 * - `futureShowingCount` (filtered by active statuses)
 */
export const TheatreScreenVirtualPipelines: VirtualPipelineStages = [
    {
        $lookup: {
            from: "theatreseats",
            localField: "_id",
            foreignField: "screen",
            as: "vpSeats",
        },
    },
    {
        $lookup: {
            from: "showings",
            localField: "_id",
            foreignField: "screen",
            as: "vpShowings",
            pipeline: [FutureShowingMatchStage],
        },
    },
    {
        $addFields: {
            seatCount: {$size: "$vpSeats"},
            futureShowingCount: {$size: "$vpShowings"},
        },
    },
    {
        $project: {
            vpSeats: 0,
            vpShowings: 0,
        }
    },
];