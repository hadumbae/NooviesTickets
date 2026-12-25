/**
 * @fileoverview Express controller returning the logged-in user.
 */

import type {Request, Response} from "express";
import createHttpError from "http-errors";
import {fetchCurrentUser} from "@/domains/authentication/_feat/current-user/fetchCurrentUser";

/**
 * Returns the user behind the request's `authToken` cookie. Runs after `isAuth`, which
 * rejects missing or invalid tokens; lets a server-rendered frontend ask "who is this?".
 */
export async function getCurrentUser(req: Request, res: Response): Promise<Response> {
    const {authUserID} = req;
    if (!authUserID) {
        throw createHttpError(401, "Authentication required.");
    }

    const user = await fetchCurrentUser({userID: authUserID});
    return res.status(200).json({user});
}
