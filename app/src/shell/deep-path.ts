import { here as pathHere } from "../base.ts";
// A screen's place in depth lives in the address (owner 07.11.2026: «роуты привязаны к экранам»): a section's
// path plus a tail, `/me/theme`, `/tables/mine`. A step deeper pushes an entry, so the browser's Back is one
// step up and a reload opens the same place; the screen's own «back» to where it came from is that same Back.

/** A path segment decoded, or null for a broken %-escape (a typed or mangled link must not throw in a render). */
export function decoded(segment: string): string | null {
  try { return decodeURIComponent(segment); } catch { return null; }
}

/** The tail of `path` under `base` when it is one of `known`; else null (the section's own front). */
export function tailOf<T extends string>(path: string, base: string, known: readonly T[]): T | null {
  const p = path.replace(/\/+$/, "");
  if (!p.startsWith(base + "/")) return null;
  const t = decoded(p.slice(base.length + 1));
  return t !== null && (known as readonly string[]).includes(t) ? (t as T) : null;
}

/** The path for a place in depth: the base for none, else base/tail. */
export const deepPath = (base: string, tail: string | null): string => (tail ? `${base}/${encodeURIComponent(tail)}` : base);

type Entry = { from?: string; i?: number } & Record<string, unknown>;

/** Go to a place in depth: the place the entry came from is Back; up from an entry that came from nowhere (a reload,
 * a place handed in) takes that entry over, so Back does not loop into the place left; anything else is a new entry.
 * Each move says so on `deep` (the Telegram Back button follows it, App.tsx). */
export function goDeep(base: string, tail: string | null, up = false): void {
  const to = deepPath(base, tail);
  const here = pathHere().replace(/\/+$/, "");
  if (to === here) return;
  const was = (history.state ?? {}) as Entry;
  if (was.from === to) return history.back();
  const told = () => { if (typeof dispatchEvent === "function" && typeof Event === "function") dispatchEvent(new Event("deep")); };
  if (up) { const { from: _f, ...rest } = was; history.replaceState(rest, "", to); return told(); }
  history.pushState({ ...was, i: (typeof was.i === "number" ? was.i : 0) + 1, from: here }, "", to);
  told();
}
