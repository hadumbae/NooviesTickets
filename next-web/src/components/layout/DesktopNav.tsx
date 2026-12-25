"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Group, Menu } from "@mantine/core";
import { ChevronDown } from "lucide-react";
import { findActiveHref, navGroups, type NavGroup, type NavVariant } from "./navConfig";

/**
 * One dropdown per group. Hidden below the `sm` breakpoint, where the sidebar takes over.
 * Until the session is known it shows the guest groups, which every variant shares.
 */
export function DesktopNav({ variant }: { variant: Promise<NavVariant> }) {
  return (
    <Suspense fallback={<DesktopNavGroups groups={navGroups.guest} />}>
      <ResolvedDesktopNav variant={variant} />
    </Suspense>
  );
}

function ResolvedDesktopNav({ variant }: { variant: Promise<NavVariant> }) {
  return <DesktopNavGroups groups={navGroups[use(variant)]} />;
}

function DesktopNavGroups({ groups }: { groups: NavGroup[] }) {
  const activeHref = findActiveHref(usePathname(), groups);

  return (
    <Group gap="xs" visibleFrom="sm">
      {groups.map((group) => {
        const groupActive = group.items.some((item) => item.href === activeHref);

        return (
          <Menu key={group.label} trigger="click-hover" position="bottom-end" withinPortal>
            <Menu.Target>
              <Button variant={groupActive ? "light" : "subtle"} rightSection={<ChevronDown size={14} />}>
                {group.label}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {group.items.map((item) => (
                <Menu.Item
                  key={item.href}
                  component={Link}
                  href={item.href}
                  leftSection={item.icon}
                  fw={item.href === activeHref ? 600 : undefined}
                >
                  {item.label}
                </Menu.Item>
              ))}
            </Menu.Dropdown>
          </Menu>
        );
      })}
    </Group>
  );
}
