/**
 * @fileoverview Route config schema for endpoints that take a movie ID in the path.
 */

import {z} from "zod";
import {ObjectIdSchema} from "@/shared/_schema/mongoose/ObjectIdSchema";

/** Validates the `:movieID` route parameter. */
export const FavouriteMovieRouteConfigSchema = z.object({
    movieID: ObjectIdSchema,
});

/** Parsed `:movieID` route parameter. */
export type FavouriteMovieRouteConfig = z.infer<typeof FavouriteMovieRouteConfigSchema>;
