/**
 * @fileoverview React Query mutation hook for refreshing authentication tokens and fetching the current user profile.
 */

import {useMutation, UseMutationResult} from "@tanstack/react-query";
import {AuthLoginPayload} from "@/domains/authentication/_feat/common/AuthLoginPayloadSchema.ts";
import {AuthMutationKeys} from "@/domains/authentication/_feat/common/AuthMutationKeys.ts";
import {getUserAuthTokenRefreshPromise} from "@/domains/authentication/_feat/user-refresh/getUserAuthTokenRefreshPromise.ts";

/** Triggers a session refresh request and validates the returned user profile data. */
export function useAuthRefreshToken(): UseMutationResult<AuthLoginPayload, unknown, void> {
    return useMutation({
        mutationKey: AuthMutationKeys.refresh(),
        mutationFn: getUserAuthTokenRefreshPromise,
    });
}