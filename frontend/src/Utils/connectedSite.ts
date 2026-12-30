import { API_URL } from "../Config/env";

export function connectedSiteOrigin(addresses: string[] = []): string | undefined {
  const apiOrigin = new URL(API_URL, window.location.origin).origin;
  let localSite: string | undefined;
  for (const address of addresses) {
    try {
      const { protocol, origin } = new URL(address);
      if (protocol !== "https:" && protocol !== "http:") continue;
      if (origin === window.location.origin) {
        if (import.meta.env.BASE_URL !== "/") localSite = origin;
        continue;
      }
      if (origin !== apiOrigin) return origin;
    } catch {
      // An app can allow all origins without specifying a site to display.
    }
  }
  return localSite;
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
