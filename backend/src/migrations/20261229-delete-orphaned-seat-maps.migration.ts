/**
 * @file 20261229-delete-orphaned-seat-maps.migration.ts
 * @summary Deletes seat maps whose showing no longer exists.
 *
 * @description
 * Theatre and screen deletes used to remove their showings without removing
 * those showings' seat maps. The showing hooks now clean up after any delete;
 * this removes what was left behind before. Reservations keep their own seat
 * snapshot, so nothing they show is lost. Safe to run more than once.
 */

import 'dotenv/config';

import mongoose from "mongoose";
import {connect} from "@/config/database.js";

connect().then(async () => {
    const seatMaps = mongoose.connection.collection("seatmaps");

    const orphans = await seatMaps.aggregate<{ _id: mongoose.Types.ObjectId }>([
        {$lookup: {from: "showings", localField: "showing", foreignField: "_id", as: "showingDoc"}},
        {$match: {showingDoc: {$size: 0}}},
        {$project: {_id: 1}},
    ]).toArray();

    const result = await seatMaps.deleteMany({_id: {$in: orphans.map(({_id}) => _id)}});
    console.log(`Deleted ${result.deletedCount} orphaned seat maps.`);
}).catch((err) => {
    console.error(err);
}).finally(async () => {
    await mongoose.disconnect();
});
