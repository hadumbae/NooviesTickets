"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Divider, NavLink, Stack, Text } from "@mantine/core";
import { findActiveHref, navGroups, type NavGroup, type NavVariant } from "./navConfig";
import { AccountControls } from "./AccountControls";

type MobileNavProps = {
  variant: Promise<NavVariant>;
  /** Closes the sidebar: client-side navigation would otherwise leave it open over the new page. */
  onNavigate: () => void;
};

/** Each group as a heading followed by its links, then the log in / log out controls. */
export function MobileNav({ variant, onNavigate }: MobileNavProps) {
  return (
    <Stack gap="md">
      <Suspense fallback={<MobileNavGroups groups={navGroups.guest} onNavigate={onNavigate} />}>
        <ResolvedMobileNav variant={variant} onNavigate={onNavigate} />
      </Suspense>
      <Divider />
      <div onClick={onNavigate}>
        <AccountControls variant={variant} />
      </div>
    </Stack>
  );
}

function ResolvedMobileNav({ variant, onNavigate }: MobileNavProps) {
  return <MobileNavGroups groups={navGroups[use(variant)]} onNavigate={onNavigate} />;
}

function MobileNavGroups({ groups, onNavigate }: { groups: NavGroup[]; onNavigate: () => void }) {
  const activeHref = findActiveHref(usePathname(), groups);

  return groups.map((group) => (
    <div key={group.label}>
      <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={4}>
        {group.label}
      </Text>
      {group.items.map((item) => (
        <NavLink
          key={item.href}
          component={Link}
          href={item.href}
          label={item.label}
          leftSection={item.icon}
          active={item.href === activeHref}
          onClick={onNavigate}
        />
      ))}
    </div>
  ));
}
