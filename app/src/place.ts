// Where the feed looks: the place the person chose, kept on this device by the web under "place.v1"
// (web/src/geo/place.ts storedPlace) — read here in the same shape, so a place chosen in the web is the place here.
// Until a place is chosen the node reads around Rome, the web's FALLBACK, and the feed says "no place chosen".
// Not here yet: the picker (web screens/Place.tsx), the place QR.
export type Place = { lat: number; lon: number; name: string; chosen: boolean };

const KEY = "place.v1";
const FALLBACK = { lat: 41.9, lon: 12.5 };

export function placeOf(raw: string | null): Place | null {
  try {
    const p = JSON.parse(raw ?? "null");
    return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && typeof p.name === "string" ? { lat: p.lat, lon: p.lon, name: p.name, chosen: true } : null;
  } catch { return null; }
}

// Screen 22's «Recent» row (owner 12.11.2026 «На устройстве, 3»): the last three places chosen, kept on this device only,
// the newest first; the same point twice is one row. Nothing goes to the node.
export const RECENT_KEY = "place.recent.v1";
export const RECENT_MAX = 3;
export type Recent = { lat: number; lon: number; name: string; cc?: string };

export function recentOf(raw: string | null): Recent[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list.filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && typeof p.name === "string").slice(0, RECENT_MAX) : [];
  } catch { return []; }
}

const same = (a: Recent, b: Recent) => a.lat.toFixed(4) === b.lat.toFixed(4) && a.lon.toFixed(4) === b.lon.toFixed(4);

export function withRecent(list: Recent[], p: Recent): Recent[] {
  const r: Recent = { lat: p.lat, lon: p.lon, name: p.name, ...(p.cc ? { cc: p.cc } : {}) };
  return [r, ...list.filter((x) => !same(x, r))].slice(0, RECENT_MAX);
}

export function recentPlaces(): Recent[] {
  try { return recentOf(localStorage.getItem(RECENT_KEY)); } catch { return []; }
}

export function rememberPlace(p: Recent): void {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(withRecent(recentPlaces(), p))); } catch { /* a closed store: no recent row */ }
}

export function storedPlace(): Place {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* a closed store: the fallback */ }
  return placeOf(raw) ?? { ...FALLBACK, name: "", chosen: false };
}
