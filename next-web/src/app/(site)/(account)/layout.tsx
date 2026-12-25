/**
 * Logged-in-only pages (profile, reservations). Sits inside the site shell;
 * `proxy.ts` will redirect logged-out visitors to the login page.
 */
export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="border-2 border-dashed border-green-600 p-3">
      <p className="mb-2 font-mono text-xs">Account layout: logged-in users only</p>
      {children}
    </div>
  );
}
