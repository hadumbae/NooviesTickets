/**
 * @fileoverview API function for refreshing user authentication session tokens.
 */

import {buildURL} from "@/shared/_feat/fetch-api/buildURL";
import {handleFetchOperation} from "@/shared/_feat/use-fetch-api/handleFetchOperation";
import {FetchRequestReturns} from "@/shared/_types/request/FetchRequestReturns";
import {AuthBaseURL} from "@/domains/authentication/_feat/common/baseURL.ts";

/** Sends a request to rotate and refresh the active authentication token. Validate the result with `AuthLoginPayloadSchema`. */
export function postRefreshAuthentication(): Promise<FetchRequestReturns> {
    const url = buildURL({baseURL: AuthBaseURL, path: "/refresh"});
    return handleFetchOperation({url, method: "POST"});
}
