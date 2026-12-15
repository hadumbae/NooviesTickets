/**
 * @file Person.middleware.ts
 *
 * Mongoose middleware for the Person schema.
 * Handles slug generation and cascading deletes
 * (movie credits and the Cloudinary profile image).
 *
 * Delete cascades live only in query middleware: in Mongoose 8, `doc.deleteOne()` (used by the
 * admin delete route) runs the `deleteOne` query hooks with an `_id` filter, so document hooks
 * would run the same cleanup twice. The helpers they use live in `Person.helpers.ts`.
 */

import {PersonSchema} from "@/domains/persons/_models/person/Person.schema.js";
import type {HydratedDocument, Query} from "mongoose";
import {generateSlug} from "@noovies-tickets/common";
import {
    cascadeQueryDelete,
    removeProfileImages,
    takeMatchedProfileImages,
} from "@/domains/persons/_models/person/Person.helpers";
import type {PersonSchemaFields} from "@/domains/persons/_models/person/Person.types";

/**
 * Pre-validation middleware.
 *
 * Regenerates the slug when the person's name changes.
 */
PersonSchema.pre(
    "validate",
    {document: true},
    async function (
        this: HydratedDocument<PersonSchemaFields>,
        next: () => void,
    ): Promise<void> {
        if (this.isModified("name")) {
            this.slug = generateSlug(this.name);
        }

        next();
    },
);

/** Pre-query `deleteOne` middleware: cascades to the first matching person's credits. */
PersonSchema.pre(
    "deleteOne",
    {query: true, document: false},
    async function (this: Query<any, PersonSchemaFields>) {
        await cascadeQueryDelete(this, true);
    },
);

/** Pre-query `deleteMany` middleware: cascades to every matching person's credits. */
PersonSchema.pre(
    "deleteMany",
    {query: true, document: false},
    async function (this: Query<any, PersonSchemaFields>) {
        await cascadeQueryDelete(this, false);
    },
);

/**
 * Post-query deletion middleware.
 *
 * Removes the deleted people's profile images from Cloudinary.
 */
PersonSchema.post(
    ["deleteOne", "deleteMany"],
    {query: true, document: false},
    async function (this: Query<any, PersonSchemaFields>) {
        const imagePublicIDs = takeMatchedProfileImages(this);
        if (imagePublicIDs.length) await removeProfileImages(imagePublicIDs);
    },
);
