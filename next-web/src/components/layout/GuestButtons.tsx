"use client";

import Link from "next/link";
import { Button, Group } from "@mantine/core";

/** Log in / Register, shown to visitors without a session. */
export function GuestButtons() {
  return (
    <Group gap="xs">
      <Button component={Link} href="/login" variant="default">
        Log in
      </Button>
      <Button component={Link} href="/register">
        Register
      </Button>
    </Group>
  );
}
