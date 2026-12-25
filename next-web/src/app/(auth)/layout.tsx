/**
 * Login and registration. No site navigation; `proxy.ts` will send
 * already-logged-in users back to the homepage.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="border-2 border-dashed border-red-500 p-3">
      <p className="mb-2 font-mono text-xs">Auth layout: redirects home if already logged in</p>
      {children}
    </div>
  );
}
