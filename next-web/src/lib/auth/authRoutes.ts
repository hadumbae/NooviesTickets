/** Pages that need a logged-in user. Everything under these prefixes is covered. */
export const PROTECTED_PREFIXES = ["/profile"];

/** Pages a logged-in user has no reason to see. */
export const GUEST_ONLY_PREFIXES = ["/login", "/register"];

/** True when `pathname` is one of `prefixes` or a page below one. */
export function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
