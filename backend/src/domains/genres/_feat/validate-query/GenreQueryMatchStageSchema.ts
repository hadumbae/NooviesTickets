/**
 * @fileoverview Zod schema for transforming genre query match parameters into a Mongoose match stage.
 */

import {z} from "zod";
import {GenreQueryFilterSchema} from "@noovies-tickets/common";
import {normaliseQueryMatchValues} from "@/shared/_feat/pipeline-schema-transformers";
import {URLParamRegexPatternSchema} from "@/shared/_feat/parse-query-string";

/**
 * Zod schema that transforms genre query match values into a Mongoose match pipeline stage.
 * The name filter is a case-insensitive partial match.
 */
export const GenreQueryMatchStageSchema = GenreQueryFilterSchema
    .extend({name: URLParamRegexPatternSchema})
    .transform(normaliseQueryMatchValues);

/** Inferred type representing the validated and transformed Mongoose match stage for genres. */
export type GenreQueryMatchStage = z.infer<typeof GenreQueryMatchStageSchema>;