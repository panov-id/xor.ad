// A table's card (docs/design/canvas/redesign/src/tables.html .tt): its game's face, what it is called, «2 of 4 seated · 1 watching», its seats as
// dots and the way in. The words of a table (its game, its variant, its counts) are here too: the feed and the wizard say them the same.
import { type Game, gameOfTable, makeTableWords, type TableCard, tableCounts } from "@sdk/new_table.ts";
import { label, say, sayCount } from "../../i18n";
import { nth } from "../../rw";
import { withSolo } from "./solo-logic";
import { storedPlace } from "../../place";
import { distanceWord, metresBetween } from "../talks/talks-logic";
import { Dots, Face } from "./parts";
import { subParts } from "./tables-logic";

const words = makeTableWords(say);
export const { gameName, variantWord } = words;

/** The counts of a table in words: «2 of 4 seated · 1 watching»; nobody watching is not said (the sheet). */
export const countsLine = (seated: number, seats: number, watching: number): string =>
  subParts([sayCount("app.tables.seated", seated, { seats }), watching > 0 ? sayCount("app.tables.watching", watching) : null]);

/**
 * The sub-line: the counts (w3_tables: nothing else on a table with no name); a table with a name says its game first and its
 * variant (never the variant that is the game's own name — «backgammon · backgammon»).
 */
export function metaOf(game: Game | undefined, set: string | undefined, named: boolean, counts: string): string {
  const variant = named && game && set ? variantWord(game.id, set) : null;
  return subParts([named && game ? label(gameName(game)) : null, variant, counts]);
}

/** What a card of GET /tables says: its name, else its game's; the sub-line from its counts. */
export function lineOf(card: TableCard): { title: string; meta: string } {
  const game = gameOfTable(card.game, card.set);
  const c = tableCounts(card as TableCard);   // reads playing, free_seats and watching only
  return {
    title: card.name || (game ? label(gameName(game)) : label("table.title")),
    meta: withSolo(metaOf(game, card.set, !!card.name, countsLine(c.seated, c.seats, c.watching)), card.solo, say("app.tables.solo")),
  };
}

/** A game's drawing in the prototype's icon set (g-<name>): the node's ids «backgammon» and «dominoes» are the sheets' «tavli» and «domino». */
export const gameIcon = (id: string | undefined): string => `g-${id === "backgammon" ? "tavli" : id === "dominoes" ? "domino" : id ?? "dots"}`;

/** A table nearby. The whole card is the button that opens it; with no `onOpen` it is drawn alone, as the wizard shows it. What it says at the end:
 *  «sit» while a seat is free, «watch» on a full table, «join» beside a neighbour who plays a puzzle alone — that one says how far it is and is
 *  marked (data-solo). `onRest`: the pointer or the focus is on it. */
export function TableTile({ id, card, title, meta, testid, d = 0, onOpen, onRest }: {
  id?: string; card: Pick<TableCard, "game" | "set" | "playing" | "free_seats" | "watching" | "solo" | "lat" | "lon">; title: string; meta?: string; testid?: string; d?: number; onOpen?: () => void; onRest?: (on: boolean) => void;
}) {
  const game = gameOfTable(card.game, card.set);
  const c = tableCounts(card as TableCard);   // reads playing, free_seats and watching only
  const solo = !!card.solo;
  const act = solo ? say("app.tables.join") : c.seated >= c.seats ? say("app.tables.watch") : say("app.tables.sit");
  // «300 m · plays a puzzle, join?»: measured here to the table's published centre (privacy §6), none without a chosen place (owner 06.11.2026)
  const at = storedPlace();
  const far = solo && at.chosen && typeof card.lat === "number" && typeof card.lon === "number"
    ? distanceWord(metresBetween(at, { lat: card.lat, lon: card.lon })) : null;
  const line = solo
    ? (far ? `${say(far.key, { n: far.n })} · ${say("app.tables.solo_line")}` : say("app.tables.solo_line"))
    : meta ?? countsLine(c.seated, c.seats, c.watching);
  const body = (
    <>
      <Face game={game?.id} />
      <span className="rw-tables-name"><b>{title}</b><small>{line}</small></span>
      <Dots seated={c.seated} seats={c.seats} watching={c.watching} />
      <span className="rw-tables-act">{act}</span>
    </>
  );
  return (
    <li data-testid={testid} data-id={id} data-solo={solo || undefined}>
      {onOpen ? (
        <button type="button" className="rw-tables-card rw-rise" style={nth(Math.min(d, 9))} onClick={onOpen}
          onPointerEnter={() => onRest?.(true)} onPointerLeave={() => onRest?.(false)} onFocus={() => onRest?.(true)} data-testid="table-open">{body}</button>
      ) : <div className="rw-tables-card rw-rise">{body}</div>}
    </li>
  );
}
