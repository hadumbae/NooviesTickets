/**
 * @fileoverview Hook for managing the client-side logout process and clearing authentication state.
 */

import {useAuthContext} from "@/domains/authentication/_feat/auth-context/useAuthContext.ts";
import {clearLocalAuthUser} from "@/domains/authentication/_feat/storage/clearLocalAuthUser.ts";

/**
 * Returns a function to clear local storage and update the AuthContext for logout.
 */
export function useLogoutAuthUser() {
    const authContext = useAuthContext();

    return () => {
        clearLocalAuthUser();
        sessionStorage.removeItem("redirectPath");

        if (authContext) {
            authContext.setUser(null);
            authContext.setLogout(true);
        }
    }
}
