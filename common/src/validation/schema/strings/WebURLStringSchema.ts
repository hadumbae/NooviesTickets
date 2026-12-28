/**
 * @fileoverview Zod schema for web addresses typed in by people, such as trailer links.
 */

import {z} from "zod";
import {StringValueSchema} from "./StringValueSchema";
import {isWebURL} from "../../../utility/urls/isWebURL";

/** Matches a leading scheme such as `https://` or `ftp://`. */
const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:\/\//i;

/** Adds `https://` to an address typed without a scheme, such as `google.com` or `www.google.com`. */
function addMissingScheme(value: unknown): unknown {
    if (typeof value !== "string") return value;

    const trimmed = value.trim();
    if (trimmed === "" || SCHEME_PATTERN.test(trimmed)) return trimmed;

    return `https://${trimmed}`;
}

/**
 * Zod schema for a web address entered by a person.
 *
 * Accepts `google.com`, `www.google.com` and `https://www.google.com`, and outputs the address with
 * its scheme (`https://google.com`), so stored values are always full links. Only http and https are
 * allowed, so the value is safe to render as a link.
 *
 * For URLs produced by other services (such as Cloudinary), use `URLStringSchema`.
 */
export const WebURLStringSchema = z.preprocess(
    addMissingScheme,
    StringValueSchema.refine(isWebURL, {message: "Must be a valid URL."}),
);

/** A full http or https address. */
export type WebURLString = z.infer<typeof WebURLStringSchema>;
