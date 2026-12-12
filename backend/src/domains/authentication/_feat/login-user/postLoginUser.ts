/**
 * @fileoverview Express controller for authenticating users and managing login sessions.
 */

import type {Request, Response} from "express";
import createHttpError from "http-errors";
import {loginUser} from "@/domains/authentication/_feat/login-user/loginUser";
import type {UserLoginInput} from "@/domains/authentication/_feat/login-user/UserLoginInputSchema";
import {createRefreshToken} from "@/domains/authentication/_feat/manage-refresh-tokens";
import {fetchRequestIP} from "@/shared/_utils/request/fetchRequestIP";
import {sendAuthSessionResponse} from "@/domains/authentication/_feat/auth-session/sendAuthSessionResponse";

/** Authenticates a user, sets the httpOnly auth cookies and returns the user with session timing. */
export async function postLoginUser(req: Request, res: Response): Promise<Response> {
    const userIp = fetchRequestIP(req);

    const data = req.validatedBody as UserLoginInput;
    if (!data) throw createHttpError(400, "Missing Request Data.");

    const {user, authHash} = await loginUser({data});
    const {issuedToken} = await createRefreshToken({userID: user._id, userIp});

    return sendAuthSessionResponse({res, user, authHash, issuedToken});
}
