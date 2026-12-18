// The tables' pure part (sosed Dusk w3_tables, w3_new-table-1..3): what a page of GET /tables becomes on the list,
// the colour a tile takes, and the wizard's steps. The node's own calls are the SDK's (@sdk/client.ts tables,
// @sdk/tables.ts create); the games, the counts and the body of POST /tables are depth/core/new_table.ts, shared
// with the web's NewTable — here it is a function a test can call.
import type { Radius } from "../../../../depth/core/client.ts";
import { type Draft, emptyDraft, gameById, pickGame, type TableCard } from "../../../../depth/core/new_table.ts";

/** The circle the list looks in and a new table is shown in: the feed's own default (the sheets have no radius to choose here). */
export const TABLES_RADIUS: Radius = 1000;

/** The tile's colour, in the sheets' order: lime, yellow, peach, lilac, round again (w3_tables, w3_new-table-1). */
export type Tone = "lime" | "yellow" | "peach" | "lilac";
const TONES: Tone[] = ["lime", "yellow", "peach", "lilac"];
export const toneAt = (index: number): Tone => TONES[((index % TONES.length) + TONES.length) % TONES.length];

/** A page after the cursor joins the list; the first page replaces it. A table seen twice (a page edge) is drawn once. */
export function mergeTables(was: readonly TableCard[], page: readonly TableCard[], after?: string): TableCard[] {
  if (!after) return [...page];
  const seen = new Set(was.map((c) => c.id));
  return [...was, ...page.filter((c) => !seen.has(c.id))];
}

/** How often an open list asks the first page again: a table made by a neighbour shows up without leaving the screen
 *  (crowd run flow-1026-070519: the list loaded once, on mount, and 7 of 7 guests did not see the new table). Once a
 *  minute: /tables, /feed and /likes share one read bucket on the node (rate_limit.ts FEED_READ_LIMITS, 300 an hour), and
 *  an open list must leave most of it to the other screens (review 26.10: every 15 s took 240 of 300). */
export const TABLES_LOOK_MS = 60_000;

/** The quiet look: with only the first page loaded it replaces the list; with more pages loaded the new tables go on top
 *  and the rest stays, so the person does not lose what they scrolled to. */
export function freshTables(was: readonly TableCard[], first: readonly TableCard[], paged: boolean): TableCard[] {
  if (!paged) return [...first];
  const seen = new Set(was.map((c) => c.id));
  return [...first.filter((c) => !seen.has(c.id)), ...was];
}

/** The tables the person sits at or liked stand above the list; the list leaves them out, so a card is never drawn twice. */
export const apart = (items: readonly TableCard[], mine: readonly TableCard[]): TableCard[] => {
  const own = new Set(mine.map((c) => c.id));
  return items.filter((c) => !own.has(c.id));
};

/** The wizard: step 1 picks a game, 2 its variant, seats and name, 3 shows the table as neighbours see it. */
export type Step = 1 | 2 | 3;
export interface Wizard { step: Step; draft: Draft }
export const startWizard = (): Wizard => ({ step: 1, draft: emptyDraft() });

/** Tapping a game's tile picks it (its first variant, its fewest seats) and stays on step 1: «Next» goes on. */
export const pick = (w: Wizard, id: string): Wizard => (gameById(id) ? { ...w, draft: pickGame(w.draft, id) } : w);

/** Step 1 needs a game; the rest are always ready (a variant and the seats stand from the pick, the name is optional). */
export const canNext = (w: Wizard): boolean => w.step === 3 ? false : w.step === 2 || w.draft.game !== null;

// A game's tile in the pick: chapayev is aimed by eye, so its tile says "needs sight" (sheet ed-games-a11y-390).
export const tileText = (id: string, name: string, needsSight: string): string => (id === "chapayev" ? `${name}, ${needsSight}` : name);
export const next = (w: Wizard): Wizard => (canNext(w) ? { ...w, step: (w.step + 1) as Step } : w);

/** Back: one step before, from step 1 out of the wizard (null) to where the person came from. */
export const back = (w: Wizard): Wizard | null => (w.step === 1 ? null : { ...w, step: (w.step - 1) as Step });

/** The browser landed the wizard's address on step `n` (Back or Forward). Back walks the draft down to it; Forward past
 * the step on screen does not move the draft, and `mend` says the address must come back to the step shown. */
export const landOn = (w: Wizard, n: number): { w: Wizard; mend: boolean } => {
  if (n > w.step) return { w, mend: true };
  let x = w; while (x.step > n) { const b = back(x); if (!b) break; x = b; }
  return { w: x, mend: false };
};

/** A table made but the node refused its name: mended where the name is typed, on step 2. */
export const nameRefused = (w: Wizard): Wizard => ({ ...w, step: 2 });

/** The sub-line of a table: its parts that are words, the variant dropped when it is the game's own name («backgammon · backgammon»). */
/** Screen 80 «1 h 40 min left» (owner 12.11 «Срок на узле»): the time to a table's end in whole minutes, rounded up so a
 *  table never reads «0 min» while it is still open; null with no end or once it is past. */
export function timeLeft(until: number | null | undefined, nowSeconds: number): { h: number; m: number } | null {
  if (typeof until !== "number" || until <= nowSeconds) return null;
  const minutes = Math.ceil((until - nowSeconds) / 60);
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}

export function subParts(parts: Array<string | null | undefined | false>): string {
  const seen = new Set<string>();
  return parts.filter((p): p is string => !!p && !seen.has(p.toLowerCase()) && !!seen.add(p.toLowerCase())).join(" · ");
}

// «Start a game» on the wide sheets (tablet_834_Tables, desktop_1440_Tables): six games in the sheets' order, each opening the
// wizard with that game picked. Only games the node sets up (depth/core new_table.ts GAMES).
export const START_GAMES = ["backgammon", "durak", "chess", "dots", "dominoes", "poker"].filter((id) => gameById(id));

/** What the table's view says about whose move it is: `turnOf` and the other player's name (none while the view is not read). */
export type LiveView = { turn: { mine: boolean; name: string | null; secondsLeft: number | null }; other: string | null };

/**
 * Screen 79's banner of the person's own live game: «<game> with <name>» and «your move · 4 min left». With the table's view
 * it says whose move and the clock of the move; without it, what the list knows — the counts and the time the table is open.
 */
export function liveBanner(
  card: Pick<TableCard, "name" | "open_until">, gameLabel: string, counts: string, view: LiveView | null, nowSeconds: number,
  say: (key: string, values?: Record<string, string | number>) => string,
): { title: string; sub: string } {
  const secs = view?.turn.secondsLeft ?? null;
  const left = secs !== null ? { h: Math.floor(Math.ceil(secs / 60) / 60), m: Math.ceil(secs / 60) % 60 } : timeLeft(card.open_until, nowSeconds);
  const turn = !view ? null : view.turn.mine ? say("app.table.your_move") : view.turn.name !== null ? say("app.table.their_move", { name: view.turn.name }) : null;
  return {
    title: view?.other && !card.name ? say("app.tables.live_with", { game: gameLabel, name: view.other }) : card.name || gameLabel,
    sub: subParts([turn ?? counts, left && say(left.h === 0 ? "app.tables.left_m" : left.m === 0 ? "app.tables.left_h" : "app.tables.left_hm", left)]),
  };
}
