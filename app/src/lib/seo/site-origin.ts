function parseOrigin(value: string | undefined) {
  try {
    const url = new URL(value ?? "");
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    // Missing or malformed values are treated as not configured.
  }
}

/**
 * Public origin for canonical URLs. A localhost NEXT_PUBLIC_APP_URL must never
 * reach a deployed page, so Vercel's own production domain is used instead.
 */
export function siteOrigin(): string | undefined {
  const configured = parseOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (configured && !["localhost", "127.0.0.1", "[::1]"].includes(configured.hostname)) {
    return configured.origin;
  }
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const deployed = vercelDomain ? parseOrigin(`https://${vercelDomain}`) : undefined;
  return (deployed ?? configured)?.origin;
}

/** Address the shop used before it had its own domain. */
export const LEGACY_HOST = "aylol-nest.vercel.app";

/** The shop's own HTTPS domain, or undefined while it still runs on the legacy address. */
export function customDomainOrigin(): string | undefined {
  const origin = siteOrigin();
  if (!origin?.startsWith("https://") || origin === `https://${LEGACY_HOST}`) return undefined;
  return origin;
}

/**
 * Origins whose Clerk sessions are accepted. Production keys share cookies with
 * every subdomain, so only the shop itself is trusted. Development keys also
 * serve localhost and preview URLs and stay unrestricted.
 */
export function clerkAuthorizedParties(): string[] | undefined {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_live_")) return undefined;
  const origin = siteOrigin();
  return origin ? [origin] : undefined;
}
