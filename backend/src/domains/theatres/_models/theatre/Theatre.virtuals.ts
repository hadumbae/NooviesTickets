/**
 * @fileoverview Virtual field definitions and plugin configurations for the Theatre schema.
 * Provides derived metrics for venue capacity and scheduling through virtual population.
 */

import {TheatreSchema} from "./Theatre.schema";
import mongooseLeanVirtuals from "mongoose-lean-virtuals";
import {buildFutureShowingMatch} from "@/domains/showings/_feat/future-showings/FutureShowingFilters";

/**
 * Virtual: screenCount
 */
TheatreSchema.virtual("screenCount", {
    ref: "TheatreScreen",
    localField: "_id",
    foreignField: "theatre",
    count: true,
});

/**
 * Virtual: seatCount
 */
TheatreSchema.virtual("seatCount", {
    ref: "TheatreSeat",
    localField: "_id",
    foreignField: "theatre",
    count: true,
});

/**
 * Virtual: futureShowingCount
 */
TheatreSchema.virtual("futureShowingCount", {
    ref: "Showing",
    localField: "_id",
    foreignField: "theatre",
    count: true,
    match: buildFutureShowingMatch,
});

/**
 * Plugin: mongoose-lean-virtuals
 */
TheatreSchema.plugin(mongooseLeanVirtuals);