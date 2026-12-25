/**
 * @fileoverview Shared options for the httpOnly auth cookies.
 */

import type {CookieOptions} from "express";
import {getEnvVariables} from "@/shared/_feat";

/**
 * Options shared by every place that sets or clears `authToken` and
 * `refreshToken`, so clearing always matches how the cookie was set.
 *
 * - unset: no attribute, leaving it to the browser
 * - `lax`: for a frontend on the same site as the API
 * - `none`: for a frontend on a different site, forces `secure: true` for `none`
 */
export function     getAuthCookieOptions(): CookieOptions {
    const {REQUIRE_SECURE_COOKIES, AUTH_COOKIE_SAME_SITE} = getEnvVariables();

    if (AUTH_COOKIE_SAME_SITE === undefined) {
        return {httpOnly: true, secure: REQUIRE_SECURE_COOKIES};
    }

    const secure = AUTH_COOKIE_SAME_SITE === "none" ? true : REQUIRE_SECURE_COOKIES;
    return {httpOnly: true, secure, sameSite: AUTH_COOKIE_SAME_SITE};
}
