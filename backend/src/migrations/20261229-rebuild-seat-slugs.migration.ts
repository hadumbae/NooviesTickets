/**
 * @file 20261229-rebuild-seat-slugs.migration.ts
 * @summary Rebuilds every TheatreSeat slug from its row and seat number.
 *
 * @description
 * Seat slugs used to be built from `layoutType`, so every seat was "seat-xxxxxx".
 * They are now built by `buildTheatreSeatSlugText` ("a-12-xxxxxx" for seats,
 * "aisle-a-3-xxxxxx" for aisles and stairs). Writes with `updateOne` so no other
 * field and no `updatedAt` changes. Running it again gives every seat a new slug.
 */

import 'dotenv/config';

import mongoose from "mongoose";
import {connect} from "@/config/database.js";
import {generateSlug} from "@noovies-tickets/common";
import {TheatreSeatModel} from "@/domains/theatre-seats/_models";
import {buildTheatreSeatSlugText} from "@/domains/theatre-seats/_models/TheatreSeat.hooks";

connect().then(async () => {
    const cursor = TheatreSeatModel.find().lean().cursor();
    let count = 0;

    for (let seat = await cursor.next(); seat !== null; seat = await cursor.next()) {
        const slug = generateSlug(buildTheatreSeatSlugText(seat));

        await TheatreSeatModel.collection.updateOne({_id: seat._id}, {$set: {slug}});
        count++;
    }

    console.log(`Rebuilt ${count} seat slugs.`);
}).catch((err) => {
    console.error(err);
}).finally(async () => {
    await mongoose.disconnect();
});
