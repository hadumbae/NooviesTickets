/**
 * @fileoverview Validates an incoming refresh token against the database and checks for revocation.
 */

import createHttpError from "http-errors";
import crypto from "crypto";
import {DateTime} from "luxon";
import {getEnvVariables} from "@/shared/_feat/env/getEnvVariables";
import type {DocumentType} from "@/shared/_types/mongoose/DocumentType";
import {RefreshTokenModel} from "@/domains/authentication/_models/refresh-token/RefreshToken.model";
import {type RefreshTokenSchemaFields} from "@/domains/authentication/_models/refresh-token/RefreshToken.types";

/** Props for the ValidateConfig type. */
type ValidateConfig = {
    token: string;
}

/**
 * True when the token was rotated moments ago. For when
 * the same client has several requests sent at once.
 */
function isWithinReuseGrace(rotatedAt?: Date): boolean {
    if (!rotatedAt) {
        return false;
    }

    const {REFRESH_REUSE_GRACE_SECONDS} = getEnvVariables();
    const graceEndsAt = DateTime.fromJSDate(rotatedAt).plus({seconds: REFRESH_REUSE_GRACE_SECONDS});

    return DateTime.now() <= graceEndsAt;
}

/**
 * Validates a refresh token string and handles revocation security rules.
 */
export async function validateStaleToken(
    {token}: ValidateConfig
): Promise<DocumentType<RefreshTokenSchemaFields>> {
    const incomingHashed = crypto.createHash("sha256").update(token).digest("hex");

    const staleToken = await RefreshTokenModel.findOne({tokenHash: incomingHashed});
    if (!staleToken) throw createHttpError(401, "Invalid. Refresh Token Required.");

    if (staleToken.revoked && !isWithinReuseGrace(staleToken.rotatedAt)) {
        await RefreshTokenModel.updateMany(
            {family: staleToken.family},
            {$set: {revoked: true}, $unset: {rotatedAt: 1}},
        );

        throw createHttpError(403, "Forbidden. Token Already Revoked.");
    }

    return staleToken;
}