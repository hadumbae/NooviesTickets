/**
 * @fileoverview Singleton manager for handling concurrent authentication token refresh promises.
 */

import {AuthLoginPayload} from "@/domains/authentication/_feat/common/AuthLoginPayloadSchema.ts";
import {refreshUserAuthToken} from "@/domains/authentication/_feat/user-refresh/refreshUserAuthToken.ts";

let refreshPromise: Promise<AuthLoginPayload> | null = null;

/** Retrieves the active token refresh promise or initializes a new one if none exists. */
export function getUserAuthTokenRefreshPromise() {
    if (!refreshPromise) {
        refreshPromise = refreshUserAuthToken().finally(() => {
            refreshPromise = null
        });
    }

    return refreshPromise;
}