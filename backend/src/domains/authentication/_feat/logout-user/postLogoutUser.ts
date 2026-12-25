/**
 * @fileoverview Express controller for logging out users and clearing authentication cookies.
 */

import type {Request, Response} from "express";
import {clearActiveRefreshToken} from "@/domains/authentication/_feat/manage-refresh-tokens/clearActiveRefreshToken";
import {getAuthCookieOptions} from "@/domains/authentication/_feat/auth-session/getAuthCookieOptions";

/**
 * Clears authentication cookies to log out the user.
 * `hasAuthToken` and `refreshBy` are no longer set, but are still cleared for browsers that hold them from older sessions.
 */
export async function postLogoutUser(req: Request, res: Response): Promise<Response> {
    const refreshToken = req.refreshToken;
    await clearActiveRefreshToken({rawString: refreshToken});
    const cookieOptions = getAuthCookieOptions();

    return res
        .status(200)
        .clearCookie("hasAuthToken")
        .clearCookie("authToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .clearCookie("refreshBy")
        .json({message: "Logged out."});
}