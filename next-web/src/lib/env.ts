/** Reads a required server env var, failing loudly instead of calling `undefined/auth/me`. */
function requireEnv(name: "API_URL" | "SITE_ORIGIN"): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See next-web/.env.example.`);
  return value;
}

/** The Express backend, for server-to-server calls. */
export const getApiUrl = () => requireEnv("API_URL");

/** This site's origin, sent as `Origin` so the backend's CORS allowlist accepts server calls. */
export const getSiteOrigin = () => requireEnv("SITE_ORIGIN");
