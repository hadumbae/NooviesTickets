import type { ReactNode } from "react";
import { Building2, CalendarClock, Clapperboard, Ticket, UserRound } from "lucide-react";

/** One link in the site navigation. */
export type NavItem = { label: string; href: string; icon: ReactNode };

/** A labelled group of links: a dropdown on desktop, a section in the mobile sidebar. */
export type NavGroup = { label: string; items: NavItem[] };

/** Which navigation the site shell shows, chosen on the server from the session. */
export type NavVariant = "guest" | "user";

const browseGroup: NavGroup = {
  label: "Browse",
  items: [
    { label: "Movies", href: "/movies", icon: <Clapperboard size={16} /> },
    { label: "Showings", href: "/showings", icon: <CalendarClock size={16} /> },
    { label: "Theatres", href: "/theatres", icon: <Building2 size={16} /> },
  ],
};

const accountGroup: NavGroup = {
  label: "Account",
  items: [
    { label: "Profile", href: "/profile", icon: <UserRound size={16} /> },
    { label: "Reservations", href: "/profile/reservations", icon: <Ticket size={16} /> },
  ],
};

/**
 * Link groups for each variant. Links only: buttons that do something
 * (log in, log out) live in `GuestButtons` and `UserMenu`.
 */
export const navGroups: Record<NavVariant, NavGroup[]> = {
  guest: [browseGroup],
  user: [browseGroup, accountGroup],
};

/**
 * The href of the link that best matches `pathname`: an exact match, or the
 * longest href the path sits under. Longest wins so that on
 * `/profile/reservations` only Reservations is active, not Profile as well.
 */
export function findActiveHref(pathname: string, groups: NavGroup[]): string | undefined {
  return groups
    .flatMap((group) => group.items.map((item) => item.href))
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
