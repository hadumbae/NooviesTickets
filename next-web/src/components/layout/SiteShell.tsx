"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AppShell, Burger, Group, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import type { NavVariant } from "./navConfig";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";
import { AccountControls } from "./AccountControls";

type SiteShellProps = {
  /** Unresolved on purpose: only the nav pieces wait for it (see `(site)/layout.tsx`). */
  variant: Promise<NavVariant>;
  children: ReactNode;
};

/**
 * Logo on the left; dropdowns and account controls on the right (desktop).
 * On mobile, a burger opens the sidebar instead. `collapsed.desktop: true`
 * keeps the sidebar hidden above the `sm` breakpoint.
 */
export function SiteShell({ variant, children }: SiteShellProps) {
  const [opened, { toggle, close }] = useDisclosure();

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 280, breakpoint: "sm", collapsed: { desktop: true, mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
            <Text component={Link} href="/" fw={700} size="lg">
              Noovies
            </Text>
          </Group>

          <Group gap="md" visibleFrom="sm">
            <DesktopNav variant={variant} />
            <AccountControls variant={variant} />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <MobileNav variant={variant} onNavigate={close} />
      </AppShell.Navbar>

      <AppShell.Main>{children}</AppShell.Main>
    </AppShell>
  );
}
