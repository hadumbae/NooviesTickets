/**
 * @fileoverview Defines the validation schema for movie trailer URLs.
 */

import {z} from "zod";
import {WebURLStringSchema} from "../../../schema/strings/WebURLStringSchema";

/** Zod schema for an optional and nullable movie trailer URL string. */
export const MovieTrailerURLSchema = WebURLStringSchema.optional().nullable();

/** Type definition for a movie trailer URL. */
export type MovieTrailerURL = z.infer<typeof MovieTrailerURLSchema>;
