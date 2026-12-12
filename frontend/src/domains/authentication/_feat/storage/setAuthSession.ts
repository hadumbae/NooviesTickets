/**
 * @fileoverview Persists the session timing returned by the login and refresh endpoints.
 */

import {AuthSession} from "@noovies-tickets/common";

/**
 * Stores when to refresh (`authExpireBy`) and when the auth token expires (`authExpiresAt`).
 * These come from the response body because the API's cookies are unreadable cross-domain.
 */
export function setAuthSession({refreshBy, expiresAt}: AuthSession): void {
    localStorage.setItem("authExpireBy", refreshBy);
    localStorage.setItem("authExpiresAt", expiresAt);
}
