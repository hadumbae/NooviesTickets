/**
 * @file 20261229-drop-screen-theatre-slug-index.migration.ts
 * @summary Drops the `theatre + slug` unique index from TheatreScreen.
 *
 * @description
 * Screen slugs are already unique across all screens (`SlugSchemaTypeOptions`),
 * so the per-theatre `idx_unique_theatre_screen_slug` index could never catch a
 * clash the global `slug_1` index missed. It was removed from the schema; this
 * drops it from the database. Safe to run more than once.
 */

import 'dotenv/config';

import mongoose from "mongoose";
import {connect} from "@/config/database.js";
import {TheatreScreenModel} from "@/domains/theatre-screens/_models/theatre-screen";

const INDEX_NAME = "idx_unique_theatre_screen_slug";

connect().then(async () => {
    const indexes = await TheatreScreenModel.collection.indexes();

    if (indexes.some(index => index.name === INDEX_NAME)) {
        await TheatreScreenModel.collection.dropIndex(INDEX_NAME);
        console.log(`Dropped ${INDEX_NAME}.`);
    } else {
        console.log(`${INDEX_NAME} not found; nothing to drop.`);
    }
}).catch((err) => {
    console.error(err);
}).finally(async () => {
    await mongoose.disconnect();
});
