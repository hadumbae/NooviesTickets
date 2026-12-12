/**
 * @fileoverview Shared response writer for the login and refresh endpoints.
 */

import type {Response} from "express";
import createHttpError from "http-errors";
import {DateTime} from "luxon";
import {convertToMilliseconds, getEnvVariables} from "@/shared/_feat";
import {AuthSessionSchema, type AuthLoginPayload} from "@noovies-tickets/common";
import {AuthUserSchema, type AuthUser} from "@/domains/authentication/_validation/AuthUserSchema";

type SendConfig = {
    res: Response;
    user: AuthUser;
    /** Signed JWT for the httpOnly `authToken` cookie. */
    authHash: string;
    /** Raw refresh token for the httpOnly `refreshToken` cookie. */
    issuedToken: string;
};

/**
 * Sets the httpOnly auth cookies and responds with the user and session timing.
 *
 * Session timing goes in the body rather than in readable cookies, because a frontend on a
 * different domain cannot read the API's cookies.
 */
export function sendAuthSessionResponse(
    {res, user, authHash, issuedToken}: SendConfig
): Response<AuthLoginPayload<typeof AuthUserSchema>> {
    const {
        REFRESH_EXPIRY_DURATION,
        REFRESH_TOKEN_LIFETIME,
        CREDENTIALS_EXPIRY_DURATION,
        REQUIRE_SECURE_COOKIES,
    } = getEnvVariables();

    const now = DateTime.utc();
    const refreshTokenLife = convertToMilliseconds({value: REFRESH_TOKEN_LIFETIME, from: "days"});
    const authTokenLife = convertToMilliseconds({value: CREDENTIALS_EXPIRY_DURATION, from: "minutes"});

    const userResult = AuthUserSchema.safeParse(user);
    const sessionResult = AuthSessionSchema.safeParse({
        refreshBy: now.plus({minutes: REFRESH_EXPIRY_DURATION}).toISO(),
        expiresAt: now.plus({milliseconds: authTokenLife}).toISO(),
    });

    if (!userResult.success || !sessionResult.success) {
        throw createHttpError(500, "Unable to generate session. Please try again.");
    }

    const payload: AuthLoginPayload<typeof AuthUserSchema> = {...sessionResult.data, user: userResult.data};

    return res
        .status(200)
        .cookie("authToken", authHash, {httpOnly: true, secure: REQUIRE_SECURE_COOKIES, maxAge: authTokenLife})
        .cookie("refreshToken", issuedToken, {httpOnly: true, secure: REQUIRE_SECURE_COOKIES, maxAge: refreshTokenLife})
        .json(payload);
}
