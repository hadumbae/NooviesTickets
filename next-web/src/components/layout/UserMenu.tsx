"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@mantine/core";
import { LogOut } from "lucide-react";

/**
 * Logged-in controls. Logout goes through the `/api` rewrite, so the backend can revoke
 * the refresh token and clear the cookies on this site's domain. `router.refresh()` then
 * re-runs the server layouts: the shell switches to the guest nav, and on a protected
 * page `proxy.ts` redirects to the login page.
 */
export function UserMenu() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const logout = async () => {
    setPending(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) console.error(`Logout failed with status ${response.status}.`);
    } catch (error) {
      console.error("Logout request failed.", error);
    } finally {
      router.refresh();
      setPending(false);
    }
  };

  return (
    <Button variant="default" leftSection={<LogOut size={16} />} onClick={logout} loading={pending}>
      Log out
    </Button>
  );
}
