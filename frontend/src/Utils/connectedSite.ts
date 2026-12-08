export function connectedSiteOrigin(addresses: string[] = []): string | undefined {
  for (const address of addresses) {
    try {
      const { protocol, origin } = new URL(address);
      if ((protocol === "https:" || protocol === "http:") && origin !== window.location.origin) return origin;
    } catch {
      // An app can allow all origins without specifying a site to display.
    }
  }
}

export function connectedSitePage(origin: string | undefined, path: string | undefined): URL | null {
  if (!origin || !path?.startsWith("/")) return null;
  try {
    const url = new URL(path, origin);
    return url.origin === origin ? url : null;
  } catch {
    return null;
  }
}
