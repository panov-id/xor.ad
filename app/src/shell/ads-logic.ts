// The ad screens of docs/newdesign4 (261, 262, 263, 267, 271, 272, 277): built, behind one flag, not visible to people (owner 02.11.2026).
// The flag is a build-time env, off unless it is exactly "1"; the node gives no ad data, so a slot shows the archive's own frame only.
// Pure functions: the slots' set and the flag's reading, tested in ads.test.ts.

export type AdSpec = { id: string; title: string; place: string; size: string; height: string; width: string };

/** The archive's slots by where they stand: its annotation (place), its size, and the box's height (the archive draws 320×100 and 320×250). */
export const AD_SLOTS = {
  "quiet-feed": { place: "quiet feed", size: "320×100", height: "var(--ad-slot-short)" },       // 262, under «Quiet around here»
  "under-liked": { place: "under Liked", size: "320×100", height: "var(--ad-slot-short)" },     // 263, under the liked list
  "talk-ended": { place: "talk ended", size: "320×250", height: "var(--ad-slot-tall)" },       // 267, a talk that faded
  "nothing-liked": { place: "nothing liked", size: "320×100", height: "var(--ad-slot-short)" }, // 271, the empty liked list
  "phrase-faded": { place: "phrase faded", size: "320×100", height: "var(--ad-slot-short)" },   // 272, one's own faded phrase
  "search-results": { place: "search results", size: "320×50", height: "var(--ad-slot-thin)" },  // 277, under the found phrases
  "tables-list": { place: "tables list", size: "320×50", height: "var(--ad-slot-thin)" }, // 264, under the tables list
  "while-you-wait": { place: "while you wait", size: "320×100", height: "var(--ad-slot-short)" }, // 265, a game waits for its opponent (the phone)
  "while-you-wait-wide": { place: "while you wait", size: "300×250", height: "var(--ad-slot-tall)", width: "var(--ad-slot-wide-w)" }, // 265, the same on the tablet and the laptop
  "after-game": { place: "after a game", size: "320×100", height: "var(--ad-slot-short)" }, // 266, the game's summary
  "empty-panel": { place: "empty panel (wide)", size: "300×250", height: "var(--ad-slot-tall)", width: "var(--ad-slot-wide-w)" }, // 268, the desktop's empty right pane
  "no-tables": { place: "no tables", size: "320×100", height: "var(--ad-slot-short)" }, // 269, nothing at the tables
  "no-talks": { place: "no talks", size: "320×100", height: "var(--ad-slot-short)" }, // 270, the empty talks list
  "talk-missed": { place: "talk missed", size: "320×100", height: "var(--ad-slot-short)" }, // 273, the offer is gone
  "dead-link": { place: "dead link", size: "320×100", height: "var(--ad-slot-short)" }, // 274, a faded link
  "hour-limit": { place: "hour limit", size: "320×100", height: "var(--ad-slot-short)" }, // 275, the composer's phrase limit
  "waiting-reply": { place: "waiting for a reply", size: "320×100", height: "var(--ad-slot-short)" }, // 276, waiting for the other's answer
  "me-bottom": { place: "me, bottom", size: "320×50", height: "var(--ad-slot-thin)" }, // 278, the bottom of Me
  "puzzle-solved": { place: "puzzle solved", size: "320×50", height: "var(--ad-slot-thin)" }, // 279, a solved puzzle
  "game-lost": { place: "game lost", size: "320×50", height: "var(--ad-slot-thin)" }, // 280, a lost game
  "watching": { place: "watching", size: "320×50", height: "var(--ad-slot-thin)" }, // 281, watching a game
  "rules": { place: "rules, between sections", size: "320×100", height: "var(--ad-slot-short)" }, // 282, the full rules
  "sidebar": { place: "sidebar (laptop)", size: "200×200", height: "var(--ad-slot-side)" }, // 283, the wide nav's side
} as const;
export type AdSlotKey = keyof typeof AD_SLOTS;

/** 261: the sponsored tile stands as the third in the feed, as the archive draws it. */
export const NATIVE_AT = 2;

/** Off unless the build says exactly "1": a typo, "true", "0" or nothing all leave the ads out. */
export function adsOn(raw: unknown): boolean {
  return raw === "1";
}

/** What a slot's component takes: the whole spec with the flag on, nothing with it off (a component given nothing draws nothing). */
export function adSpec(slot: AdSlotKey, title: string, on: boolean): AdSpec | undefined {
  if (!on) return undefined;
  const s = AD_SLOTS[slot];
  return { id: s.place, title, place: s.place, size: s.size, height: s.height, width: "width" in s ? s.width : "100%" };
}

/** The feed's rows with a hole (null) where the sponsored tile goes; the rows unchanged with the flag off or with fewer than two. */
export function withAd<T>(rows: readonly T[], on: boolean): Array<T | null> {
  if (!on || rows.length < NATIVE_AT) return [...rows];
  return [...rows.slice(0, NATIVE_AT), null, ...rows.slice(NATIVE_AT)];
}
