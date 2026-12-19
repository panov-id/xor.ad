// The page may be served under a prefix (a build with APP_BASE=/app/, vite.config.ts `base`): the router thinks in
// paths without it (/feed), the address bar carries it (/app/feed). Read the address through here(); every write
// into history goes through installBase(), which puts the prefix on a path that lacks it. Without APP_BASE the
// prefix is "" and every function here returns its argument.

/** "/app/" (vite's BASE_URL) → "/app"; "/" or nothing → "". */
export const baseOf = (url: string | undefined): string => (url ?? "").replace(/\/+$/, "");

// import.meta.env is vite's; the plain node the unit tests run in has none.
export const BASE = baseOf((import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL);

/** The address's path without the prefix; a path outside the prefix stays as it is. */
export function stripBase(path: string, base: string = BASE): string {
  if (!base) return path;
  if (path === base) return "/";
  return path.startsWith(base + "/") ? path.slice(base.length) : path;
}

/** A history url with the prefix: an own path (/feed) gets it, a full URL, a query-only or an already prefixed one does not. */
export function withBase(url: string, base: string = BASE): string {
  if (!base || !url.startsWith("/") || url.startsWith("//")) return url;
  if (url === base || url.startsWith(base + "/") || url.startsWith(base + "?") || url.startsWith(base + "#")) return url;
  return base + url;
}

/** location.pathname as the router sees it. */
export const here = (): string => stripBase(location.pathname);

type Writer = (data: unknown, unused: string, url?: string | URL | null) => void;

/** Wrap pushState and replaceState of `h` so a path written without the prefix lands with it (once per page). */
export function installBase(h: { pushState: Writer; replaceState: Writer }, base: string = BASE): void {
  if (!base) return;
  for (const name of ["pushState", "replaceState"] as const) {
    const own = h[name].bind(h) as Writer;
    h[name] = (data, unused, url) => own(data, unused, typeof url === "string" ? withBase(url, base) : url);
  }
}
