// What the tables' screens of the redesign share (docs/design/canvas/redesign/src/tables.html): a seat, the seats as dots, a table's card,
// the drawing of a game's board before its first move, and the tiles of the twelve games.
import type { ReactNode } from "react";
import { GAMES } from "@sdk/new_table.ts";
import { label, say } from "../../i18n";
import { Ico, List, nth, Row } from "../../rw";
import { CHESS_BODY, CHESS_FOOT } from "./boards";
import { pieceShape } from "./boards-logic";
import { MOVE_SECONDS } from "./table-logic";
import { tileText } from "./tables-logic";
import { gameIcon, gameName } from "./table-row";

/** The game's round face. */
export const Face = ({ game, size = 26 }: { game?: string; size?: number }) => <span className="rw-tables-face" aria-hidden="true"><Ico name={gameIcon(game)} size={size} /></span>;

/** A seat per dot, filled where someone sits; the eye with the number of those who watch. For the eye alone: the line beside says it. */
export function Dots({ seated, seats, watching = 0 }: { seated: number; seats: number; watching?: number }) {
  return (
    <span className="rw-tables-dots" aria-hidden="true">
      {Array.from({ length: Math.max(1, seats) }, (_, i) => <i key={i} data-on={i < seated ? "" : undefined} />)}
      {watching > 0 && <><Ico name="eye" size={16} />{watching}</>}
    </span>
  );
}

/** A player at the table. `up`: it is their move (filled); `free`: nobody sits here yet (a dashed place). */
export function Seat({ name, note, up, free, icon = free ? "plus" : "me", testid, children }: { name: ReactNode; note?: ReactNode; up?: boolean; free?: boolean; icon?: string; testid?: string; children?: ReactNode }) {
  return (
    <div className="rw-tables-seat" data-up={up ? "" : undefined} data-free={free ? "" : undefined} data-testid={testid}>
      <span className="rw-tables-ava" aria-hidden="true"><Ico name={icon} size={free ? 20 : 22} /></span>
      <span className="rw-grow">{free ? <small>{name}</small> : <b>{name}</b>}{note && <small>{note}</small>}</span>
      {children}
    </div>
  );
}
export const Seats = ({ children, many }: { children: ReactNode; many?: boolean }) => <div className="rw-tables-seats" data-many={many ? "" : undefined}>{children}</div>;

/** What is played, how long a move is, and the rules. */
export function TableFacts({ game, clock, left, onRules }: { game?: string; clock?: ReactNode; left?: ReactNode; onRules?: () => void }) {
  const g = GAMES.find((x) => x.id === game);
  return (
    <List>
      {g && <Row icon={gameIcon(g.id)} title={label(gameName(g))} data-testid="start-kind" />}
      <Row icon="clock" title={clock ?? say("app.table.minutes", { n: MOVE_SECONDS / 60 })} value={left} data-testid="start-time" />
      {onRules && <Row icon="doc" title={say("app.start.rules")} go onClick={onRules} data-testid="start-rules" />}
    </List>
  );
}

/** The twelve games, in the sheet's order. */
export const TILE_IDS = ["backgammon", "durak", "chess", "checkers", "dots", "dominoes", "reversi", "four", "battleship", "poker", "hangman", "chapayev"] as const;
export function GameTiles({ ids = TILE_IDS, on, onPick, testid, name, box }: { ids?: readonly string[]; on: string | null; onPick: (id: string) => void; testid: (id: string) => string; name: string; box?: string }) {
  return (
    <div className="rw-tables-pick" role="radiogroup" aria-label={name} data-testid={box}>
      {ids.map((id, i) => {
        const g = GAMES.find((x) => x.id === id)!;
        return (
          <button key={id} type="button" role="radio" className="rw-tables-tile rw-rise" style={nth((i % 3) + Math.floor(i / 3))} aria-checked={on === id} onClick={() => onPick(id)} data-testid={testid(id)}>
            <Ico name={gameIcon(id)} size={44} /><span>{tileText(id, label(gameName(g)), say("app.nt.needs_sight"))}</span>
          </button>
        );
      })}
    </div>
  );
}

const BACK = [..."RNBQKBNR"];
const each = <T,>(n: number, of: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => of(i));
const field = (n: number, s: number) => each(n * n, (i) => { const c = i % n, r = (i - c) / n; return (c + r) % 2 ? <rect key={i} x={c * s} y={r * s} width={s} height={s} className="rw-tables-art-dark" /> : null; });
const men = (rows: number[], mine: boolean, all = false) => rows.flatMap((r) => each(8, (c) => (all || (c + r) % 2) ? <circle key={`${r}${c}`} cx={c * 12 + 6} cy={r * 12 + 6} r="4.3" className="rw-tables-art-man" data-mine={mine ? "" : undefined} /> : null));
const chessRow = (r: number, letters: string[], mine: boolean) => letters.map((l, c) => (
  <g key={`${r}${c}`} transform={`translate(${c * 12} ${r * 12})`} className="rw-tables-art-piece" data-mine={mine ? "" : undefined}><path d={CHESS_FOOT} /><path d={pieceShape(CHESS_BODY, l === "P" ? "" : l)} /></g>));
// the men of backgammon as the game begins: the column from the left, the top row or not, how many, whose
const BG: [number, boolean, number, boolean][] = [[0, true, 5, true], [4, true, 3, false], [6, true, 5, false], [11, true, 2, true], [0, false, 5, false], [4, false, 3, true], [6, false, 5, true], [11, false, 2, false]];

function drawing(game: string): { box: string; body: ReactNode } | null {
  if (game === "chess") return { box: "0 0 96 96", body: <>{field(8, 12)}{chessRow(0, BACK, false)}{chessRow(1, each(8, () => "P"), false)}{chessRow(6, each(8, () => "P"), true)}{chessRow(7, BACK, true)}</> };
  if (game === "checkers") return { box: "0 0 96 96", body: <>{field(8, 12)}{men([0, 1, 2], false)}{men([5, 6, 7], true)}</> };
  if (game === "chapayev") return { box: "0 0 96 96", body: <>{field(8, 12)}{men([0], false, true)}{men([7], true, true)}</> };
  if (game === "reversi") return { box: "0 0 96 96", body: <>{field(8, 12)}{[[3, 3, 1], [4, 4, 1], [3, 4, 0], [4, 3, 0]].map(([r, c, m]) => <circle key={`${r}${c}`} cx={c * 12 + 6} cy={r * 12 + 6} r="4.6" className="rw-tables-art-man" data-mine={m ? "" : undefined} />)}</> };
  if (game === "battleship") return { box: "0 0 100 100", body: <>{field(10, 10)}{[[1, 1, 4, 1], [7, 2, 1, 3], [2, 4, 3, 1], [1, 7, 1, 2], [5, 6, 2, 1], [8, 8, 1, 1], [4, 8, 1, 1]].map(([c, r, w, h]) => <rect key={`${c}${r}`} x={c * 10 + 1.5} y={r * 10 + 1.5} width={w * 10 - 3} height={h * 10 - 3} rx="3" className="rw-tables-art-man" data-mine="" />)}</> };
  if (game === "dots") return { box: "0 0 96 96", body: <>{["M12 12H36", "M36 36V60", "M60 60H84", "M60 36V60"].map((d, i) => <path key={d} d={d} className="rw-tables-art-line" data-mine={i % 2 ? undefined : ""} />)}{each(16, (i) => <circle key={i} cx={12 + (i % 4) * 24} cy={12 + Math.floor(i / 4) * 24} r="3" className="rw-tables-art-man" />)}</> };
  if (game === "four") return { box: "0 0 84 72", body: <><rect width="84" height="72" className="rw-tables-art-dark" />{each(42, (i) => <circle key={i} cx={(i % 7) * 12 + 6} cy={Math.floor(i / 7) * 12 + 6} r="4.7" className="rw-tables-art-hole" />)}</> };
  if (game === "backgammon") return { box: "0 0 652 500", body: <>
    <rect x="588" width="64" height="500" className="rw-tables-art-dark" />
    {each(24, (i) => { const c = i % 12, top = i < 12, x = c * 49; return <path key={i} d={top ? `M${x} 0L${x + 24.5} 215L${x + 49} 0Z` : `M${x} 500L${x + 24.5} 285L${x + 49} 500Z`} className="rw-tables-art-point" data-mine={(c + (top ? 0 : 1)) % 2 ? "" : undefined} />; })}
    {BG.flatMap(([c, top, n, mine]) => each(n, (k) => <circle key={`${c}${top}${k}`} cx={c * 49 + 24.5} cy={top ? 24 + k * 40 : 476 - k * 40} r="20" className="rw-tables-art-man" data-mine={mine ? "" : undefined} />))}
  </> };
  return null;
}

/** The game's board before the first move, a picture: the panel's small one and the place of the board until the round starts. A game of cards or of
 *  words has no board to lay out, its sign stands on the sheet. */
export function BoardArt({ game, className }: { game: string; className?: string }) {
  const d = drawing(game), g = GAMES.find((x) => x.id === game);
  const name = `${say("web.table.board")}${g ? `, ${label(gameName(g))}` : ""}`;
  return (
    <div className={`rw-tables-art ${className ?? ""}`} data-game={game} role="img" aria-label={name}>
      {d ? <svg viewBox={d.box} aria-hidden="true">{d.body}</svg> : <Ico name={gameIcon(game)} size={96} />}
    </div>
  );
}
