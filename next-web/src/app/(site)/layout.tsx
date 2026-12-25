import { SiteShell } from "@/components/layout/SiteShell";
import type { NavVariant } from "@/components/layout/navConfig";
import { getSessionUser } from "@/lib/auth/getSessionUser";

/**
 * Site shell for every customer-facing page.
 *
 * The session promise is deliberately NOT awaited here. With Cache Components on,
 * awaiting cookies at layout level would block the whole route from prerendering;
 * passing the promise lets the shell ship instantly and only the nav waits (inside
 * `<Suspense>` in `SiteShell`). This is display only: redirects for logged-in-only
 * pages belong in `proxy.ts`, not here.
 */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  const variant: Promise<NavVariant> = getSessionUser().then((user) => (user ? "user" : "guest"));
  return <SiteShell variant={variant}>{children}</SiteShell>;
}
