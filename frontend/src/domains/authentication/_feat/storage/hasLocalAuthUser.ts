/**
 * @fileoverview Checks whether a signed-in user is persisted locally.
 */

/** Returns true when a user from a previous login or refresh is stored. */
export function hasLocalAuthUser(): boolean {
    return localStorage.getItem("authUser") !== null;
}
