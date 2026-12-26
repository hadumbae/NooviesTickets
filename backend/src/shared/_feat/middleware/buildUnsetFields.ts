/**
 * @fileoverview Middleware that marks the fields an update request left empty, so the update can remove them.
 */

import type {Model} from "mongoose";
import type {NextFunction, Request, RequestHandler, Response} from "express";

type UnsetFieldsParams<TModel> = {
    /** The route's model. Types the keys, and is checked at startup so a renamed field fails loudly. */
    model: Model<TModel>;
    /** The fields an admin may clear on this route. Nothing outside this list is ever unset. */
    keys: (keyof TModel & string)[];
};

/**
 * Creates middleware that sets `req.unsetFields` to the listed keys the validated body leaves out
 * (or sends as `undefined`), so `updateDocument` removes them from the stored document.
 *
 * Forms leave an emptied optional field out of the request; without this, the old value would stay.
 * Only the listed keys are ever unset: a field that is merely optional (left out to mean "no change"
 * or "use the default") is kept unless it is listed.
 *
 * Must run after `validateZodSchema`.
 *
 * @throws {Error} At startup, if a key is not a field of the model's schema.
 */
export function buildUnsetFields<TModel>({model, keys}: UnsetFieldsParams<TModel>): RequestHandler {
    const unknownKeys = keys.filter(key => !model.schema.path(key));

    if (unknownKeys.length > 0) {
        throw new Error(`buildUnsetFields: ${model.modelName} has no field(s) ${unknownKeys.join(", ")}.`);
    }

    return (req: Request, _res: Response, next: NextFunction) => {
        if (req.validatedBody) {
            const body = req.validatedBody as Record<string, unknown>;
            const unsetKeys = keys.filter(key => body[key] === undefined);

            req.unsetFields = Object.fromEntries(unsetKeys.map(key => [key, 1]));
        }

        next();
    };
}
