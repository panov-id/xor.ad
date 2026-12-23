// The stand's build only (chat-stand.tsx): one position of each of the twelve games of a talk, /stand/chat-game-<set>, in
// the node's own shape of a seat's view (relay/node/src/lib/tables_*.ts *For), mid-game, my move, the field well filled.
// I am seat 1. In backgammon and chapayev the other one started (order [2, 1]), so the node's board is from their side and
// mine is the turned one: my men (the accent's) must still stand as mine, at the bottom (T-082.7.13).
import type { ChatGameView } from "@sdk/chat_games.ts";
import type { BoardClass } from "@sdk/tables.ts";

const view = (klass: BoardClass, set: string, state: Record<string, unknown>, score: Record<string, number> = {}): ChatGameView =>
  ({ class: klass, set, your_seat: 1, pending: null, board: { seq: 9, state: { order: [1, 2], ...state }, turn: 1, score, expires_at: null } });

// cells "a1".."j10" of a grid: "K@e1" is a letter on a cell, "d4" alone a man of `piece`
const men = (seat: number, piece: string, cells: string) =>
  Object.fromEntries(cells.split(" ").map((c) => (c.includes("@") ? [c.split("@")[1], { seat, piece: c.split("@")[0] }] : [c, { seat, piece }])));
const list = (cells: string) => cells.split(" ");

const DECK = {
  hands: { "1": ["6H", "8D", "10C", "JS", "QH", "AS"], "2": { count: 5 } }, stock: { count: 14 }, played: ["7S", "10S", "7D", "KD", "KS"], trump: "9H",
  table: [{ attack: "7S", beat: "10S" }, { attack: "7D", beat: "KD" }, { attack: "KS", beat: null }], attacker: 2, defender: 1, thrower: 2, discard: { count: 6 }, out: [], durak: null, transfer: false,
};

// as I see it: my men plus; the node keeps it from order[0]'s side, so theirs is this turned over
const MY_POINTS = [-1, 0, 0, 0, 0, 4, 0, 3, 0, 0, -1, 4, -5, 0, 0, 0, -2, 0, -4, -2, 0, 0, 2, 2];
const POINTS = [...MY_POINTS].reverse().map((n) => (n === 0 ? 0 : -n));

export const STAND_GAMES: Record<string, ChatGameView> = {
  backgammon: view("dice", "backgammon", { order: [2, 1], dice: { rolled: null, claim: null, board: { points: POINTS, bar: [0, 0], off: [0, 0] } } }),
  "36": view("deck", "36", { deck: DECK }),
  chess: view("grid", "chess", { grid: { rules: "chess", claim: null, low: 1, high: 2, cells: {
    ...men(1, "P", "R@a1 N@c3 B@c4 Q@e2 K@g1 R@f1 B@g5 N@f3 a2 b2 c2 d3 e4 f2 g2 h2"),
    ...men(2, "P", "R@a8 N@c6 B@c5 Q@e7 K@g8 R@f8 B@g4 N@f6 a7 b7 c7 d6 e5 f7 g7 h7"),
  } } }),
  checkers: view("grid", "checkers", { grid: { rules: "checkers", claim: null, low: 1, high: 2, cells: {
    ...men(1, "M", "a1 c1 e1 g1 b2 f2 h2 a3 c3 d4 g3"), ...men(2, "M", "b8 d8 f8 h8 a7 e7 g7 d6 f6 h6 e5"),
  } } }),
  "3x3": view("dots", "3x3", { dots: { n: 3, edges: ["h:0:0", "v:0:0", "v:0:1", "h:1:0", "h:0:1", "h:1:1", "v:0:2", "h:2:2", "v:2:0", "h:3:1", "v:1:3"], boxes: { "0:0": 1, "0:1": 2 } } }, { "1": 1, "2": 1 }),
  "double-six": view("free", "double-six", { free: {
    hands: { "1": ["6:6", "5:2", "4:4", "3:1", "2:0", "6:1", "5:5"], "2": { count: 5 } }, boneyard: { count: 6 },
    line: ["1:4", "4:6", "6:3", "3:3", "3:0", "0:5", "5:4", "4:2", "2:6", "6:5"],
  } }),
  reversi: view("grid", "reversi", { grid: { rules: "reversi", claim: null, cells: {
    ...men(1, "O", "c4 d4 e4 f4 d5 c6 e3 f5"), ...men(2, "O", "d3 e5 d6 e6 f6 c3 g4 c5 b4"),
  } } }),
  four: view("grid", "four", { grid: { rules: "four", claim: null, cells: {
    ...men(1, "O", "d1 d3 e2 c3 b2 e4"), ...men(2, "O", "d2 c1 e1 c2 e3 b1"),
  } } }),
  battleship: view("grid", "battleship", { sea: { phase: "shoot", size: 10, fleet: [4, 3, 3, 2, 2, 2, 1, 1, 1, 1],
    fleets: { "1": ["a1 a2 a3 a4", "c1 c2 c3", "e1 e2 e3", "a6 a7", "c6 c7", "e6 e7", "h1", "h3", "h5", "h7"].map(list), "2": { placed: true } },
    shots: { "1": { b2: "miss", d4: "hit", e4: "hit", g7: "sunk", i2: "miss", f9: "miss", c8: "miss" }, "2": { a1: "hit", a2: "hit", h3: "sunk", d5: "miss", j10: "miss", g2: "miss" } },
  } }),
  poker: view("deck", "poker", { poker: {
    chips: { "1": 940, "2": 980 }, blinds: [10, 20], button: 1, hand: 3, street: "flop", board: ["7H", "KD", "2C"], holes: { "1": ["AS", "KH"], "2": { count: 2 } },
    bets: { "1": 0, "2": 40 }, pot: 120, current: 40, min_raise: 80, folded: [], to_act: 1, stock: { count: 45 }, last: null, winner: null,
  } }),
  // the Russian set: its 32+ letters make the tallest keyboard of the alphabets the picker offers first
  ru: view("word", "ru", { word: { setter: 2, set: "ru", alphabet: [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"], word: null, mask: "_о_ед", guessed: ["о", "е", "а", "д", "к"], misses: 2, misses_left: 4 } }),
  chapayev: view("physics", "chapayev", { order: [2, 1], physics: { cells: Object.fromEntries(["7:7", "6:7", "4:7", "3:6", "2:7", "1:7", "0:7"].map((c) => [c, 1])
    .concat(["7:0", "6:0", "5:1", "3:0", "1:0", "0:0"].map((c) => [c, 2]))) } }, { "1": 2, "2": 1 }),
};
