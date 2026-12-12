/**
 * @fileoverview Utility for performing standardized fetch requests with integrated parsing and error handling.
 */

import {FetchRequestReturns} from "@/shared/_types/request/FetchRequestReturns.ts";
import {RequestMethod} from "@/shared/_types/request/RequestMethod.ts";
import {handleBadResponse} from "@/shared/_feat/use-fetch-api/bad-response";
import {executeFetch} from "@/shared/_feat/use-fetch-api/fetch";
import {clearLocalAuthUser} from "@/domains/authentication/_feat/storage/clearLocalAuthUser.ts";
import {hasLocalAuthUser} from "@/domains/authentication/_feat/storage/hasLocalAuthUser.ts";
import {isRefreshEligible} from "@/domains/authentication/_feat/user-refresh/isRefreshEligible.ts";
import {getUserAuthTokenRefreshPromise} from "@/domains/authentication/_feat/user-refresh/getUserAuthTokenRefreshPromise.ts";
import { parseJSON } from "@noovies-tickets/common";

type useFetchAPIParams<TPayload> = {
    url: string;
    method?: RequestMethod;
    data?: TPayload;
    signal?: AbortSignal;
};

/** Performs a standardized fetch request with automatic JSON parsing and error handling. */
export async function handleFetchOperation<TReturns = unknown, TPayload = unknown>(
    {url, data, signal, method = "GET"}: useFetchAPIParams<TPayload>
): Promise<FetchRequestReturns<TReturns>> {
    // --- SETUP ---

    const funcName = handleFetchOperation.name;

    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;

    const headers: HeadersInit = isFormData
        ? {}
        : {"Content-Type": "application/json"};

    const body: BodyInit | undefined = data
        ? (isFormData ? (data as FormData) : JSON.stringify(data))
        : undefined;

    // --- EXECUTE ---

    const fetchConfig = {url, method, headers, body, signal};
    let response: Response = await executeFetch(fetchConfig);

    if (response.status === 401 && isRefreshEligible(url) && hasLocalAuthUser()) {
        let refreshed = false;

        try {
            await getUserAuthTokenRefreshPromise();
            refreshed = true;
        } catch (error: unknown) {
            clearLocalAuthUser();
        }

        if (refreshed) {
            response = await executeFetch(fetchConfig);
        }
    }

    const raw = await response.text();

    if (!response.ok) {
        handleBadResponse({response, source: funcName, rawPayload: raw});
    }

    const result = parseJSON<TReturns>({
        raw,
        statusCode: response.status,
    });

    return {
        result,
    };
}