/**
 * @file Person.helpers.ts
 *
 * Helpers for the Person model's middleware: cascading query deletes
 * and Cloudinary profile image cleanup.
 */

import type {Query} from "mongoose";
import {MovieCreditModel} from "@/domains/movie-credits/_models/credit/MovieCredit.model";
import {removeCloudinaryImage} from "@/shared/_feat/manage-cloudinary-images";
import type {PersonSchemaFields} from "@/domains/persons/_models/person/Person.types";

/**
 * Removes profile images from Cloudinary after their people are deleted.
 *
 * A failure is logged rather than thrown: the person is already gone, and an
 * image left in Cloudinary should not turn a successful delete into an error.
 */
export async function removeProfileImages(publicIDs: string[]): Promise<void> {
    const results = await Promise.allSettled(
        publicIDs.map((public_id) => removeCloudinaryImage({public_id})),
    );

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(`Person deleted, but failed to remove profile image "${publicIDs[index]}".`, result.reason);
        }
    });
}

/** Profile images of the people a delete query matched, kept between its pre and post hooks. */
const imagesByQuery = new WeakMap<object, string[]>();

/** Returns the profile images a delete query's pre hook recorded, and forgets them. */
export function takeMatchedProfileImages(query: object): string[] {
    const imagePublicIDs = imagesByQuery.get(query) ?? [];
    imagesByQuery.delete(query);
    return imagePublicIDs;
}

/**
 * Finds the people a delete query matches, deletes their MovieCredit documents,
 * and remembers their profile images for the post hook. Works for any filter, not only `_id`.
 * `firstOnly` mirrors `deleteOne`, which removes only the first match.
 */
export async function cascadeQueryDelete(query: Query<any, PersonSchemaFields>, firstOnly: boolean): Promise<void> {
    const finder = query.model
        .find(query.getFilter())
        .select("_id profileImage.public_id")
        .lean<Pick<PersonSchemaFields, "_id" | "profileImage">[]>();

    const people = await (firstOnly ? finder.limit(1) : finder);
    if (people.length === 0) return;

    const ids = people.map(({_id}) => _id);
    const imagePublicIDs = people
        .map(({profileImage}) => profileImage?.public_id)
        .filter((id): id is string => Boolean(id));

    imagesByQuery.set(query, imagePublicIDs);
    await MovieCreditModel.deleteMany({person: {$in: ids}});
}
