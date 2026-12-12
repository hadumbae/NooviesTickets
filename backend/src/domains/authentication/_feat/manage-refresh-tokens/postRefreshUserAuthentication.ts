/**
 * @fileoverview Express route controller for handling user authentication session refreshes and cookie rotation.
 */

import type {Request, Response} from 'express'
import createHttpError from "http-errors";
import {
    updateUserAuthCredentials
} from "@/domains/authentication/_feat/manage-refresh-tokens/updateUserAuthCredentials";
import {fetchRequestIP} from "@/shared/_utils/request/fetchRequestIP";
import {sendAuthSessionResponse} from "@/domains/authentication/_feat/auth-session/sendAuthSessionResponse";

/** Rotates the session tokens and returns the user with fresh session timing. */
export async function postRefreshUserAuthentication(req: Request, res: Response) {
    const ipAddress = fetchRequestIP(req);
    const incomingToken = req.refreshToken;

    if (!incomingToken) {
        throw createHttpError(401, "Missing refresh token.");
    }

    const {user, issuedToken, authHash} = await updateUserAuthCredentials({incomingToken, ipAddress});

    return sendAuthSessionResponse({res, user, authHash, issuedToken});
}
