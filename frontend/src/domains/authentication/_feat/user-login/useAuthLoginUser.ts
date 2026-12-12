/**
 * @fileoverview Hook for managing the user login mutation and associated side effects.
 */

import {useMutation, UseMutationResult} from "@tanstack/react-query";
import {validateData} from "@/shared/_feat/validate-data/validateData.ts";
import {AuthLoginFormData} from "@/domains/authentication/_feat/user-login/AuthLoginFormSchema.ts";
import {AuthMutationKeys} from "@/domains/authentication/_feat/common/AuthMutationKeys.ts";
import {postLoginUser} from "@/domains/authentication/_feat/user-login/postLoginUser.ts";
import {AuthLoginPayload, AuthLoginPayloadSchema} from "@/domains/authentication/_feat/common/AuthLoginPayloadSchema.ts";

/** Hook to perform the user login mutation and validate the returned user and session timing. */
export function useAuthLoginUser(): UseMutationResult<AuthLoginPayload, unknown, AuthLoginFormData> {
    const submitLoginData = async (data: AuthLoginFormData): Promise<AuthLoginPayload> => {
        const {result} = await postLoginUser(data);
        const {data: parsedData, success, error} = validateData({
            data: result,
            schema: AuthLoginPayloadSchema,
            message: "Invalid Login API Response.",
        });

        if (!success) throw error;
        return parsedData;
    };

    return useMutation({
        mutationKey: AuthMutationKeys.login(),
        mutationFn: submitLoginData,
    });
}
