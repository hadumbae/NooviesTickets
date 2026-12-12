/**
 * @fileoverview Utility function for refreshing authentication tokens and fetching validated user data.
 */

import {postRefreshAuthentication} from "@/domains/authentication/_feat/user-refresh/postRefreshAuthentication.ts";
import {validateData} from "@/shared/_feat/validate-data/validateData.ts";
import {AuthLoginPayload, AuthLoginPayloadSchema} from "@/domains/authentication/_feat/common/AuthLoginPayloadSchema.ts";
import {setAuthSession} from "@/domains/authentication/_feat/storage/setAuthSession.ts";

/**
 * Triggers a token refresh request, validates the payload and persists the user and session timing.
 * Persisting here keeps storage current whichever caller (AuthProvider or a 401 retry) triggered the refresh.
 */
export async function refreshUserAuthToken(): Promise<AuthLoginPayload> {
    const {result} = await postRefreshAuthentication();
    const {data: parsedData, success, error} = validateData({
        data: result,
        schema: AuthLoginPayloadSchema,
        message: "Invalid Refresh API Response.",
    });

    if (!success) throw error;

    localStorage.setItem("authUser", JSON.stringify(parsedData.user));
    setAuthSession(parsedData);

    return parsedData;
}
