"use client";

import { Suspense, use } from "react";
import { Skeleton } from "@mantine/core";
import type { NavVariant } from "./navConfig";
import { GuestButtons } from "./GuestButtons";
import { UserMenu } from "./UserMenu";

/**
 * Log in / Register for guests, Log out for users. Nothing sensible to show
 * before the session is known, so the fallback is a same-sized placeholder.
 */
export function AccountControls({ variant }: { variant: Promise<NavVariant> }) {
  return (
    <Suspense fallback={<Skeleton h={36} w={180} />}>
      <ResolvedAccountControls variant={variant} />
    </Suspense>
  );
}

function ResolvedAccountControls({ variant }: { variant: Promise<NavVariant> }) {
  return use(variant) === "user" ? <UserMenu /> : <GuestButtons />;
}
