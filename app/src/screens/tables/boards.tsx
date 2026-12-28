// The boards on the table's panel (sheets w3_table-*), one per game, each drawing its own part of the node's state
// (relay/node/src/lib/tables_*.ts) through table-logic.ts; a tap is a move only in turn (onMove given), the node
// refuses the rest. Testids: four, four-col-<a..g>; dots, dot, edge-<id>, box; hangman, gallows, mask, slot, key-<letter>,
// word-input, word-go; reversi, cell-<a1..h8>; squares, sq-<a1..h8>; backgammon, die, roll, moved, bg-half, bg-whole, bg-point-<n>, bg-bar, bg-step, bg-off; dominoes, line-bone, hand-bone, end-left, end-right, draw.
import { Button, Field, Ico, Notice } from "../../rw";
import { useMinWidth } from "../../shell/useMinWidth";
import { missedLetters, pieceShape, yardBars } from "./boards-logic";
import { useState } from "react";
import { LANG, say } from "../../i18n";
import { capital } from "../../i18n-core";
import { InFoot } from "./foot-slot";
import { DurakBoard, DurakUnder } from "./boards-deck";
import { ChapayevBoard } from "./boards-physics";
import { PokerBoard, PokerUnder } from "./boards-poker";
import { SeaBoard, SeaUnder } from "./boards-sea";
import { type BoardState, bgLayout, diceOf, diceStep, menAt, nodePoint, type PortesStep, sideOf, sidesOf,dominoView, dotsLayout, dotsStateOf, fourColumns, freeOf, gridOf, hangmanView, pipsOf, reversiCells, squares, tapSquare, wordOf } from "./table-logic";

type Move = (m: unknown) => void;
// `seats`: the playing seats by number, for a state with no `order` of its own; which side is mine is the order's word (sidesOf).
export type BoardProps = { state: BoardState; seat: number; seats?: number[]; over?: boolean; onMove?: Move };

/** The board for a game (class and set as the node names them); a board knows nothing of the screen it stands on. */
export function Board({ klass, set, ...props }: BoardProps & { klass: string; set: string }) {
  if (klass === "grid" && set === "four") return <FourBoard {...props} />;
  if (klass === "grid" && set === "reversi") return <ReversiBoard {...props} />;
  if (klass === "grid" && (set === "checkers" || set === "chess")) return <SquaresBoard {...props} chess={set === "chess"} />;
  if (klass === "grid" && set === "battleship") return <SeaBoard {...props} />;
  if (klass === "physics") return <ChapayevBoard {...props} />;
  if (klass === "deck") return set === "poker" ? <PokerBoard {...props} /> : <DurakBoard {...props} />;
  if (klass === "dots") return <DotsBoard {...props} />;
  if (klass === "dice") return <BackgammonBoard {...props} />;
  if (klass === "free") return <DominoesBoard {...props} />;
  if (klass === "word") return <HangmanBoard {...props} />;
  return null;
}

/** What a game keeps under its panel (battleship: my own sea; durak: take, pass on, done); null for the games with nothing there. */
export function BoardUnder({ klass, set, ...props }: BoardProps & { klass: string; set: string }) {
  if (klass === "grid" && set === "battleship") return <SeaUnder {...props} />;
  if (klass === "deck") return set === "poker" ? <PokerUnder {...props} /> : <DurakUnder {...props} />;
  return null;
}

// Four in a row (w3_table-four): 7 columns of 6, a tap anywhere in an open column drops a piece in it ({column}).
export function FourBoard({ state, seat, onMove }: BoardProps) {
  const grid = gridOf(state);
  if (!grid) return null;
  const cols = fourColumns(grid, seat);
  return (
    <>
    {/* an arrow over each column, right above the field; a full column's one goes out */}
    {onMove && <p className="rw-h3 rw-tables-hint">{say("rw.tables.drop")}</p>}
    {onMove && (
      <div className="rw-tables-drops" role="group" aria-label={say("web.table.columns")}>
        {cols.map((c) => (
          <button key={c.column} type="button" disabled={!c.open} onClick={() => onMove({ column: c.column })}
            aria-label={say("web.table.column", { col: c.column })} data-testid={`four-drop-${c.column}`}><Ico name="down" size={24} /></button>
        ))}
      </div>
    )}
    <div className="tg-four" role="group" aria-label={say("web.table.columns")} data-testid="four">
      {cols.map((c) => (
        <button key={c.column} type="button" className="tg-col" disabled={!onMove || !c.open} onClick={() => onMove?.({ column: c.column })}
          aria-label={say("web.table.column", { col: c.column })} data-testid={`four-col-${c.column}`}>
          {c.cells.map((s, i) => <span key={i} className="tg-cell" data-stand={s} />)}
        </button>
      ))}
    </div>
    </>
  );
}

// Dots (w3_table-dots): the dots, the taken edges as lines, closed boxes in their owner's tone; a free edge is a press
// ({edge}) with a wide touch area around its thin line.
// A line's name for a screen reader: row, column (from 1) and direction; a taken one says so (web.table.edge_*).
const edgeName = (e: { dir: string; r: number; c: number; taken: boolean }) => {
  const name = say(e.dir === "h" ? "web.table.edge_h" : "web.table.edge_v", { row: e.r + 1, col: e.c + 1 });
  return e.taken ? say("web.table.edge_taken", { edge: name }) : name;
};
export function DotsBoard({ state, seat, onMove }: BoardProps) {
  const dots = dotsStateOf(state);
  if (!dots) return null;
  const l = dotsLayout(dots, seat);
  const at = (r: number, c: number) => ({ "--r": r, "--c": c }) as React.CSSProperties;
  return (
    <div className="tg-dots" style={{ "--n": l.n } as React.CSSProperties} role="group" aria-label={say("web.table.board")} data-testid="dots">
      {l.boxes.map((b) => <span key={`b${b.r}:${b.c}`} className="tg-box" data-stand={b.stand} style={at(b.r, b.c)} data-testid="box" />)}
      {l.edges.map((e) => (
        <button key={e.id} type="button" className="tg-edge" data-dir={e.dir} data-taken={e.taken || undefined} style={at(e.r, e.c)}
          disabled={e.taken || !onMove} onClick={() => onMove?.({ edge: e.id })} aria-label={edgeName(e)} data-testid={`edge-${e.id}`}>
          <span />
        </button>
      ))}
      {Array.from({ length: (l.n + 1) ** 2 }, (_, i) => <span key={`d${i}`} className="tg-dot" style={at(Math.floor(i / (l.n + 1)), i % (l.n + 1))} data-testid="dot" />)}
    </div>
  );
}

// The gallows by misses (six, relay tables_word.ts MISSES): the frame always, then head, body, two arms, two legs.
const GALLOWS = ["M10 150 H70", "M30 150 V10 H90 V30", "", "", "", "", "", ""];
const MAN = ["M90 50 m-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0", "M90 63 V100", "M90 75 L75 88", "M90 75 L105 88", "M90 100 L77 118", "M90 100 L103 118"];

// Hangman (w3_table-hangman): the gallows, the word as slots (a hidden letter is its underline), the keyboard of the
// set's alphabet — a tried letter is spent; the setter in turn sets the word instead ({word}, the node's moderator
// reads it), the guesser in turn taps a letter ({letter}).
export function HangmanBoard({ state, seat, onMove }: BoardProps) {
  const [word, setWord] = useState("");
  const w = wordOf(state);
  if (!w) return null;
  const h = hangmanView(w, seat, !!onMove);
  // the prototype keeps the missed letters beside the gallows, crossed out
  const missed = missedLetters(w.guessed, h.slots);
  return (
    <div className="tg-hangman" data-testid="hangman" data-mode={h.mode}>
      {/* setting the word: what it is for, the field with its count, the rule; the field submits the form in the foot (form=) */}
      {h.mode === "set" ? (
        <div className="rw-stack rw-tables-word" data-gap="16" data-testid="hangman-set">
          <h2 className="rw-h2">{say("app.table.word_title")}</h2>
          <Field label={say("web.table.set_word")} quiet form="hang-set" value={word} maxLength={12} onChange={setWord} autoComplete="off" data-testid="word-input"
            count={<span data-testid="word-count">{word.trim() ? say("app.table.word_letters", { n: [...word.trim()].length }) : ""}</span>} />
          <Notice role="note">{say("app.table.word_rule")}</Notice>
        </div>
      ) : (
      <div className="tg-hang-row">
      <svg className="tg-gallows" viewBox="0 0 120 160" role="img" aria-label={say("web.table.guessed", { letters: (Array.isArray(w.guessed) ? w.guessed.filter((l) => typeof l === "string") : []).join(" ") || "—", misses: h.misses })} data-testid="gallows">
        {GALLOWS.filter(Boolean).map((d) => <path key={d} d={d} />)}
        {MAN.slice(0, h.misses).map((d) => <path key={d} d={d} />)}
      </svg>
      <div className="tg-hang-side">
        <p className="tg-misses" lang={w.set || undefined} data-testid="misses">{missed.map((l) => <span key={l} className="tg-miss">{l}</span>)}</p>
        <p className="tg-mask" lang={w.set || undefined} data-testid="mask" aria-label={h.slots.map((c) => c ?? "_").join(" ")}>
          {h.slots.map((c, i) => <span key={i} className="tg-slot" data-testid="slot">{c ?? ""}</span>)}
        </p>
      </div>
      </div>
      )}
      {h.mode === "set"
        ? (
          <InFoot><form id="hang-set" className="tg-set" onSubmit={(e) => { e.preventDefault(); const v = word.trim(); if (v) { onMove?.({ word: v }); setWord(""); } }}>
            <Button type="submit" disabled={[...word.trim()].length < 4} data-testid="word-go">{say("web.table.set")}</Button>
          </form></InFoot>
        )
        : h.mode === "guess" && (
          // hangman-turn: the keyboard stands in the foot, as the prototype has it; out of turn there is none
          <InFoot><div className="tg-keys" data-hang="" role="group" aria-label={say("web.table.letter")}>
            {h.rows.map((row, r) => (
              <div key={r} className="tg-key-row" lang={w.set || undefined}>
                {row.map((k) => (
                  <button key={k.letter} type="button" className="tg-key" data-used={k.used || undefined} disabled={k.used || h.mode !== "guess"}
                    onClick={() => onMove?.({ letter: k.letter })} aria-label={k.letter} data-testid={`key-${k.letter}`}>{k.used ? "" : k.letter}</button>
                ))}
              </div>
            ))}
          </div></InFoot>
        )}
    </div>
  );
}

// Reversi (w3_table-reversi): the 8×8 field over the whole panel, the pieces, and a dot on each cell where a piece of mine
// would turn one of theirs — the moves the node will take; a tap there is the move ({to}).
export function ReversiBoard({ state, seat, onMove }: BoardProps) {
  const grid = gridOf(state);
  if (!grid) return null;
  return (
    <div className="tg-reversi" role="group" aria-label={say("web.table.board")} data-testid="reversi">
      {reversiCells(grid, seat).map((c) => (
        <button key={c.id} type="button" className="tg-sq" disabled={!onMove || !c.legal} onClick={() => onMove?.({ to: c.id })}
          aria-label={say(c.stand === "mine" ? "web.table.cell_mine" : c.stand === "theirs" ? "web.table.cell_theirs" : "web.table.cell_free", { cell: c.id })}
          data-testid={`cell-${c.id}`}>
          {c.stand !== "free" && <span className="tg-piece" data-stand={c.stand} />}
          {c.stand === "free" && c.legal && onMove && <span className="tg-hint" />}
        </button>
      ))}
    </div>
  );
}

// A chess piece as the prototype draws it (docs/newdesign/proto/chess-*.html): a cell of 12, a foot, then the body by
// the piece's letter ("" is a pawn); mine in the accent, theirs in their tone.
export const CHESS_FOOT = "M2.4 10.4H9.6L8.6 8.6H3.4Z";
export const CHESS_BODY: Record<string, string> = {
  K: "M3.4 8.6L3.6 4.4H8.4L8.6 8.6Z M6 4.4V1.4 M4.7 2.6H7.3",
  Q: "M3.2 8.6L2.6 3.4L4.6 5.4L6 2.2L7.4 5.4L9.4 3.4L8.8 8.6Z",
  R: "M3.6 2.8H8.4V8.6H3.6Z",
  B: "M6 2C9 4.4 8 7.4 7.6 8.6H4.4C4 7.4 3 4.4 6 2Z",
  N: "M3.8 8.6L4.2 4.4L6.8 2.4L8.6 5.4L6.4 6L8 8.6Z",
  "": "M8 5.2A2 2 0 1 1 4 5.2A2 2 0 1 1 8 5.2Z",
};
function ChessPiece({ letter, stand }: { letter: string; stand: string }) {
  // not only the tone (T-052.8): mine is solid, theirs an outline (sheet fill, thicker stroke)
  const mine = stand === "mine";
  const tone = mine ? "var(--accent)" : "var(--theirs)";
  return (
    <svg className="tg-chess" viewBox="0 0 12 12" aria-hidden="true" fill={mine ? tone : "var(--c-sheet)"} stroke={tone} strokeWidth={mine ? 0.5 : 1.1} data-piece={letter || "P"}>
      <path d={CHESS_FOOT} /><path d={pieceShape(CHESS_BODY, letter)} />
    </svg>
  );
}

// Checkers and chess (w3_table-checkers, w3_table-chess): the chequered field, the pieces (a chess piece drawn by its letter);
// a tap picks a piece of mine (a yellow ring), the next tap on a square not mine is the move ({from, to}).
export function SquaresBoard({ state, seat, onMove, chess }: BoardProps & { chess: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const grid = gridOf(state);
  if (!grid) return null;
  const tap = (id: string) => {
    const next = tapSquare(grid, seat, picked, id);
    setPicked(next.picked);
    if (next.move) onMove?.(next.move);
  };
  return (
    <div className="tg-squares" data-chess={chess || undefined} role="group" aria-label={say("web.table.board")} data-testid="squares">
      {squares(grid, seat).map((q) => (
        <button key={q.id} type="button" className="tg-sq2" data-tint={q.tint || undefined} disabled={!onMove} onClick={() => tap(q.id)}
          aria-pressed={picked === q.id || undefined}
          aria-label={say(q.stand === "mine" ? "web.table.cell_mine" : q.stand === "theirs" ? "web.table.cell_theirs" : "web.table.cell_free", { cell: q.id })}
          data-testid={`sq-${q.id}`}>
          {q.stand !== "free" && <span className="tg-man" data-stand={q.stand} data-picked={picked === q.id || undefined}>{chess ? <ChessPiece letter={q.letter} stand={q.stand} /> : q.letter}</span>}
        </button>
      ))}
    </div>
  );
}

// Backgammon (w3_table-backgammon): the field (two halves of twelve points and the bar) and the node's dice. The node
// rolls, keeps the men and checks each move (relay tables_portes.ts, owner 12.11b). In turn: roll ({roll: true}), then
// the steps picked point by point, then «move made» ({move: [{from, to}]}). The whole board by default from the tablet
// width (archive 206 at 820 and 1440 draws all 24 points), my half on a phone; the toggle overrides.
export function BackgammonBoard({ state, onMove, seat, seats, over }: BoardProps) {
  const d = diceOf(state);
  const wide = useMinWidth("--nd-bp-split");
  const [picked, setWhole] = useState<boolean | null>(null);
  const whole = picked ?? (wide || !!over);   // a round that is over is looked at whole
  const [steps, setSteps] = useState<PortesStep[]>([]);
  const [from, setFrom] = useState<number | "bar" | null>(null);
  if (!d) return null;
  const step = diceStep(d, !!onMove);
  const side = sideOf(sidesOf(state, seats), seat);
  const b = d.board;
  const cols = whole ? 12 : 6;
  // the field: 652×500 from the tablet up, 334×402 on a phone; BW is the points' part, the strip of the bar is what is left
  const [W, H, BW, TRI] = wide ? [652, 500, 588, 215] : [334, 402, 288, 172];
  const w = BW / cols;
  const r = Math.min(w * 0.42, H * 0.0465);
  const gap = Math.min(r * 2.05, (H * 0.46 - 2 * r - 4) / 4);   // five men keep to their half
  const cx = (col: number) => col * w + w / 2;
  const at = (point: number) => bgLayout(whole).find((x) => x.point === point);
  // where a man stands: the n-th of its stack (0 nearest the edge)
  const manY = (top: boolean, n: number) => (top ? r + 4 + n * gap : H - r - 4 - n * gap);
  const barX = (BW + W) / 2, barR = Math.min(20, (W - BW) * 0.4), barY = (theirs: boolean) => H / 2 + (theirs ? -33 : 33);
  const die = wide ? 48 : 40;
  // my men can be picked only on my move with the dice rolled; otherwise a tap on the whole board zooms in to my half (screen 208's line)
  const canPick = !!onMove && !!d.rolled && !!b;
  const pick = (mine: number | "bar" | "off") => {
    if (whole && !canPick) return setWhole(false);
    if (!onMove || !d.rolled || !b) return;
    if (from === null) {
      if (mine === "bar") { if (b.bar[side] > 0) setFrom("bar"); } else if (mine !== "off" && menAt(b, side, mine) > 0) setFrom(mine);
      return;
    }
    if (mine === from) return setFrom(null);
    if (mine === "bar" || steps.length >= 4) return;
    const node: PortesStep = { from: from === "bar" ? "bar" : nodePoint(side, from), to: mine === "off" ? "off" : nodePoint(side, mine) };
    setSteps([...steps, node]);
    setFrom(mine === "off" ? null : mine);
  };
  const mineOf = (p: number | "bar" | "off") => (typeof p === "number" ? nodePoint(side, p) : p);
  const send = () => {
    onMove?.(step === "roll" ? { roll: true } : { move: steps });
    setSteps([]);
    setFrom(null);
  };
  const xy = (p: number | "bar" | "off"): [number, number] => {
    if (p === "bar" || p === "off") return [barX, p === "bar" ? barY(true) : barY(false)];
    const mine = mineOf(p) as number;
    const l = at(mine);
    return l ? [cx(l.col), manY(l.top, 0)] : [barX, H / 2];
  };
  return (
    <div className="tg-bg-wrap">
      {/* the switch «Your half / Whole board»; under the whole board, the line that a tap on a half brings it closer */}
      {b && (
        <div className="rw-tables-half" role="radiogroup" aria-label={say("app.table.bg_switch")} data-testid="bg-seg">
          <button type="button" role="radio" aria-checked={!whole} onClick={() => setWhole(false)} data-testid="bg-half">{say("app.table.bg_half")}</button>
          <button type="button" role="radio" aria-checked={whole} onClick={() => setWhole(true)} data-testid="bg-whole">{say("app.table.bg_whole")}</button>
        </div>
      )}
      <div className="tg-bg-svg" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={d.rolled ? say("web.table.rolled", { dice: d.rolled.join(" · ") }) : say("web.table.not_rolled")} data-testid="backgammon">
          <rect className="tg-bg-strip" x={BW} y="0" width={W - BW} height={H} onClick={() => pick(from === null ? "bar" : "off")} data-testid="bg-bar" />
          {bgLayout(whole).map(({ point, col, top }) => {
            const x = col * w;
            const n = b ? menAt(b, side, point) : 0;
            const shown = Math.min(Math.abs(n), 5);
            return (
              <g key={point} onClick={() => pick(point)} data-testid={`bg-point-${point}`} data-men={n || undefined} data-from={from === point || undefined}>
                <path d={top ? `M${x} 0 L${x + w / 2} ${TRI} L${x + w} 0Z` : `M${x} ${H} L${x + w / 2} ${H - TRI} L${x + w} ${H}Z`} className="tg-bg-tri" data-tone={(col + (top ? 0 : 1)) % 2} />
                {Array.from({ length: shown }, (_, k) => <circle key={k} cx={cx(col)} cy={manY(top, k)} r={r} className="tg-bg-man" data-mine={n > 0 || undefined} />)}
                {Math.abs(n) > 5 && <text x={cx(col)} y={manY(top, 4) + 5} className="tg-bg-count">{Math.abs(n)}</text>}
              </g>
            );
          })}
          {b && b.bar[side === 0 ? 1 : 0] > 0 && <circle cx={barX} cy={barY(true)} r={barR} className="tg-bg-man" data-testid="bg-bar-theirs" />}
          {b && b.bar[side] > 0 && <circle cx={barX} cy={barY(false)} r={barR} className="tg-bg-man" data-mine="" data-testid="bg-bar-mine" />}
          {b && <text x={barX} y={H - 14} className="tg-bg-count" data-testid="bg-off">{b.off[side]}</text>}
          {steps.map((s, k) => {
            const [x1, y1] = xy(s.from === "bar" ? "bar" : s.from);
            const [x2, y2] = xy(s.to === "off" ? "off" : s.to);
            return <path key={k} d={`M${x1} ${y1} L${x2} ${y2}`} className="tg-bg-path" data-testid="bg-step" />;
          })}
          {d.rolled?.map((face, k) => (
            <g key={k} data-testid="die" data-face={face}>
              <rect x={W * 0.45 - die - 8 + k * (die + 16)} y={(H - die) / 2} width={die} height={die} rx="12" className="tg-bg-die" />
              <text x={W * 0.45 - die / 2 - 8 + k * (die + 16)} y={H / 2 + 7} className="tg-bg-face">{face}</text>
            </g>
          ))}
        </svg>
      </div>
      {b && whole && !canPick && <p className="rw-lbl rw-tables-hint" role="status" data-testid="bg-hint">{say("app.table.bg_hint")}</p>}
      {step && (<InFoot>
        {/* T-082 F44: the die alone did not say what the button does */}
        <Button icon={step === "roll" ? "dice" : "check"} onClick={send} data-testid={step}>{capital(say(step === "roll" ? "web.table.roll" : "web.table.moved"), LANG)}</Button>
      </InFoot>)}
    </div>
  );
}

// A bone: two halves of pips (none for a blank), lying in the line or standing (a double in the line).
function Bone({ a, b, standing, testid }: { a: number; b: number; standing?: boolean; testid?: string }) {
  const half = (n: number) => <span className="tg-half">{Array.from({ length: 9 }, (_, k) => <span key={k} className="tg-dpip" data-on={pipsOf(n).includes(k) || undefined} />)}</span>;
  return <span className="tg-bone" data-standing={standing || undefined} data-testid={testid}>{half(a)}{half(b)}</span>;
}

// Dominoes (w3_table-dominoes): the line as laid (a double stands across it), then my hand. A tap on a bone that fits
// one end plays it there ({play, end}); one that fits both asks which; none fits — take one from the boneyard ({draw}).
export function DominoesBoard({ state, seat, onMove }: BoardProps) {
  const [ask, setAsk] = useState<string | null>(null);
  const f = freeOf(state);
  if (!f) return null;
  const v = dominoView(f, seat);
  const play = (bone: string, ends: Array<"left" | "right">) => {
    if (ends.length === 1) { setAsk(null); onMove?.({ play: bone, end: ends[0] }); } else if (ends.length === 2) setAsk(bone);
  };
  return (
    <div className="tg-dominoes" data-testid="dominoes">
      {/* the boneyard as the prototype shows it: a small upright bar per bone left, top right (at most 7) */}
      <span className="tg-yard" role="img" aria-label={say("app.table.draw")} data-count={typeof f.boneyard?.count === "number" ? f.boneyard.count : 0} data-testid="boneyard">
        {Array.from({ length: yardBars(f.boneyard) }, (_, i) => <span key={i} className="tg-yard-bone" />)}
      </span>
      <div className="tg-dline" role="list" aria-label={say("web.table.board")}>
        {v.line.map((l, i) => <span key={i} role="listitem" aria-label={l.bone}><Bone a={l.a} b={l.b} standing={l.double} testid="line-bone" /></span>)}
      </div>
      <div className="tg-hand" role="group" aria-label={say("web.table.hand")}>
        {v.hand.map((h) => (
          <button key={h.bone} type="button" className="tg-hand-bone" disabled={!onMove || h.ends.length === 0} aria-pressed={ask === h.bone || undefined}
            onClick={() => play(h.bone, h.ends)} aria-label={h.bone} data-testid="hand-bone">
            <Bone a={h.a} b={h.b} />
          </button>
        ))}
      </div>
      {ask && (<InFoot>
        <div className="rw-line">
          <Button kind="soft" icon="back" onClick={() => { onMove?.({ play: ask, end: "left" }); setAsk(null); }} data-testid="end-left">{say("app.table.to_left")}</Button>
          <Button icon="chev" onClick={() => { onMove?.({ play: ask, end: "right" }); setAsk(null); }} data-testid="end-right">{say("app.table.to_right")}</Button>
        </div>
      </InFoot>)}
      {onMove && v.draw && <InFoot><Button kind="soft" icon="box" onClick={() => onMove({ draw: true })} data-testid="draw">{say("app.table.draw")}</Button></InFoot>}
    </div>
  );
}
