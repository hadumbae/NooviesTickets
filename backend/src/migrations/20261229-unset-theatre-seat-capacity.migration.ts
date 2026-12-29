/**
 * @file 20261229-unset-theatre-seat-capacity.migration.ts
 * @summary Removes the `seatCapacity` field from every theatre.
 *
 * @description
 * Theatres no longer store a seat capacity: each screen has its own `capacity`,
 * and a theatre's seats are counted from the seats that reference it
 * (`seatCount`). Safe to run more than once.
 */

import 'dotenv/config';

import mongoose from "mongoose";
import {connect} from "@/config/database.js";

connect().then(async () => {
    const result = await mongoose.connection.collection("theatres").updateMany(
        {seatCapacity: {$exists: true}},
        {$unset: {seatCapacity: ""}},
    );
    console.log(`Removed seatCapacity from ${result.modifiedCount} theatres.`);
}).catch((err) => {
    console.error(err);
}).finally(async () => {
    await mongoose.disconnect();
});
