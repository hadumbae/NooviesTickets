/**
 * @fileoverview Utility functions for generating unique, URL-safe slugs with random ID suffixes.
 */

import slugify from "slugify";
import {customAlphabet} from "nanoid";

/**
 * Generates a URL-safe slug from a string with an appended random alphanumeric suffix.
 *
 * `maxLength` limits the whole slug, suffix included, so it fits the models' 50-character slug field.
 * Text that slugifies to nothing (e.g. only symbols) gives just the suffix.
 */
export function generateSlug(text: string, idLength: number = 6, maxLength: number = 50): string {
    const nID = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", idLength)();

    const baseLength = Math.max(maxLength - idLength - 1, 0);
    const baseSlug = slugify(text, {lower: true, strict: true})
        .slice(0, baseLength)
        .replace(/-+$/, "");

    return baseSlug ? `${baseSlug}-${nID}` : nID;
}
