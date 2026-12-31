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
