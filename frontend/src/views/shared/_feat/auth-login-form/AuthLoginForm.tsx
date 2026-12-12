/**
 * @fileoverview Form provider and hooks for handling user login form state and submission.
 */

import {createForm} from "@/shared/_feat";
import {AuthLoginPayload} from "@/domains/authentication/_feat/common/AuthLoginPayloadSchema.ts";
import {useAuthLoginUser} from "@/domains/authentication/_feat/user-login/useAuthLoginUser.ts";
import {
    AuthLoginFormData,
    AuthLoginFormSchema,
    AuthLoginFormValues
} from "@/domains/authentication/_feat/user-login/AuthLoginFormSchema";

const {SubmitForm} = createForm<
    AuthLoginFormValues,
    AuthLoginFormData,
    unknown,
    AuthLoginPayload
>({
    formName: "auth-login-form",
    schema: AuthLoginFormSchema,
    mutation: useAuthLoginUser,
    defaultValues: {
        email: "",
        password: "",
    },
});

export {
    /** Form component provider for authentication login. */
        SubmitForm as AuthLoginForm,
}