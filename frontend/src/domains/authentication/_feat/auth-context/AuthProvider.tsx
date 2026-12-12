/**
 * @fileoverview Authentication context provider that manages user state and periodic validation of persisted credentials.
 *
 * Session state lives in localStorage (`authUser`, `authExpireBy`, `authExpiresAt`), written from the
 * login and refresh responses. The API's cookies are not read here: when the frontend and API are on
 * different domains, they are invisible to frontend JavaScript.
 */

import {ReactElement, ReactNode, useEffect, useRef, useState} from "react";
import {User, UserSchema} from "@/domains/users/_schema/user/UserSchema";
import {getAuthExpireBy, hasLocalAuthUser} from "@/domains/authentication/_feat/storage";
import {AuthContext, AuthUserContextValue} from "@/domains/authentication/_feat/auth-context/AuthContext.ts";
import {useAuthRefreshToken} from "@/domains/authentication/_feat/user-refresh/useAuthRefreshToken.ts";
import {toast} from "react-toastify";

/** How often the stored session is checked, in milliseconds. */
const SESSION_CHECK_INTERVAL = 1000 * 30;

/** Props for the AuthProvider component. */
type ProviderProps = {
    children: ReactNode;
};

/** Reads the user persisted by the last login or refresh, or null if missing or invalid. */
function readStoredUser(): User | null {
    const authUser = localStorage.getItem("authUser");
    if (!authUser) return null;

    try {
        return UserSchema.parse(JSON.parse(authUser));
    } catch {
        return null;
    }
}

/** Component that manages and distributes authentication state via React Context. */
export function AuthProvider(
    {children}: ProviderProps
): ReactElement {
    // --- STATE ---

    const isRefreshingToken = useRef<boolean>(false);
    const [logout, setLogout] = useState<boolean>(false);

    // Restored optimistically; if the session has lapsed, the first refresh check below
    // either renews it or logs the user out.
    const [user, setUser] = useState<User | null>(readStoredUser);

    const {mutateAsync: refreshToken} = useAuthRefreshToken();

    // --- HOOKS ---

    useEffect(() => {
        const handleRefresh = async () => {
            try {
                const {user} = await refreshToken();
                setUser(user);
                setLogout(false);
            } catch (error: unknown) {
                toast.error("An error occurred with authentication.");
                setUser(null);
                setLogout(true);
            } finally {
                isRefreshingToken.current = false;
            }
        }

        const checkRefresh = () => {
            const expireBy = getAuthExpireBy();

            if (user !== null && Date.now() > expireBy.toMillis() && !isRefreshingToken.current) {
                isRefreshingToken.current = true;
                handleRefresh();
            }
        };

        checkRefresh();
        const interval = setInterval(checkRefresh, SESSION_CHECK_INTERVAL);

        return () => clearInterval(interval);
    }, [user, refreshToken]);

    useEffect(() => {
        // Picks up a logout from another tab or a failed 401 retry, both of which clear storage.
        const interval = setInterval(() => {
            if (user !== null && !hasLocalAuthUser()) {
                setUser(null);
                setLogout(true);
            }
        }, SESSION_CHECK_INTERVAL);

        return () => clearInterval(interval);
    }, [user]);

    const contextValue: AuthUserContextValue = {
        isAdmin: user?.roles.includes("ADMIN") ?? false,
        user,
        setUser,
        logout,
        setLogout,
    };

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}
