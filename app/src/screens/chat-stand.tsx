// The stand's build only (VITE_STAND=1): the conversation pane drawn from a view of its own, the sheet's people and
// lines (redesign, talks.html stand-chat*), so the frames and the measure read the geometry without a
// node's keys or socket. /stand/chat, /stand/chat-over, /stand/chat-more (the «…» sheet open over it) and /stand/chat-game (Nino's four in a
// row, accepted, my move); T-066.5.2: /stand/chat-keys (the peer asks for new keys), /stand/chat-safety (the safety code's screen) and
// /stand/chat-game-offer (Nino offers chess, my answer); T-082.7.12: /stand/chat-game-pick (no game yet, the twelve tiles) and
// /stand/chat-game-<set> (a position of each of the twelve, chat-stand-games.ts); from the desktop width every pane but the safety code's stands
// in the three-pane shell, as in the app. The real conversation is e2e's (chat paths).
import { useMemo, type ReactNode } from "react";
import type { ChatView } from "@platform/chat/chat_state.ts";
import { ChatPane } from "./Chat";
import { say } from "../i18n";
import { Round, RwScreen, Top } from "../rw";
import { useMinWidth } from "../shell/useMinWidth";
import { TalksList } from "./talks/Inbox";
import type { TalkRow } from "./talks/talks-logic";
import { ChatMenu } from "./chat-menu";
import { ChatGamePane } from "./chat-game";
import { stageOf } from "./chat-game-logic";
import type { ChatGameView } from "@sdk/chat_games.ts";
import { STAND_GAMES } from "./chat-stand-games";

// 21:01 … 21:05 in the stand's zone (the measure runs the browser in UTC).
const AT = Date.UTC(2026, 9, 18, 21, 0) / 1000;
const NOW = AT + 6 * 60;

export function standView(over: boolean): ChatView {
  const row = {
    kind: "chat" as const, id: "chat-stand", me: "me", key_epoch: 1, rekey_requested: false,
    peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" },
    name: "Nino", age: 27, state: over ? "ended" as const : "open" as const, chat_expires_at: NOW + 38 * 60, my_span: 60,
  };
  const lines = [
    { id: "1", text: "Gamarjoba! Are you from this street too? 👋", mine: false, at: AT - 12 * 60 },
    { id: "2", text: "Yes, right by the market", mine: true, at: AT - 11 * 60, state: "sent" as const },
    { id: "3", text: "Then we are almost neighbours", mine: false, at: AT - 9 * 60 },
    { id: "4", text: "Almost: one yard between us", mine: true, at: AT - 8 * 60, state: "sent" as const },
    { id: "5", text: "The river is loud today, we hear it even here", mine: false, at: AT - 3 * 60 },
    { id: "6", text: "Here too. At least it is not hot 🌿", mine: true, at: AT - 60, state: "sent" as const },
    { id: "7", text: "Saw your phrase about the bakery 🥖", mine: false, at: AT + 60 },
    { id: "8", text: "Yes! Is there one open after ten?", mine: true, at: AT + 120, state: "sent" as const },
    { id: "9", text: "The round oven on Leselidze. Best puri around", mine: false, at: AT + 240 },
    { id: "10", text: "Perfect. Backgammon after? 🎲", mine: true, at: AT + 300, state: "sent" as const },
  ];
  return {
    row, lines, status: { key: "web.chat.connected" }, peerAway: false, peerAge: 27, missed: false,
    keysState: "open", keysError: null, over, blocked: false, error: null, span: 60, endsAt: NOW + 38 * 60,
    safety: null, busy: false, kept: { epoch: 1 }, gameOpen: false, gameBump: 0,
    starters: [{ position: 1, text: "Backgammon in the yard…", mode: "talk", liked_by: "them" }],
    askedByPeer: false, waitingForPeer: false,
  };
}

const none = () => {};
// w3_chat-game's position (the table's w3_table-four too): mine (seat 2) lime, Nino's (seat 1) peach; columns a..g, rows from the bottom.
const FOUR: Record<string, number> = { d4: 1, d3: 2, e3: 1, c2: 2, d2: 1, e2: 2, b1: 2, c1: 1, d1: 2, e1: 2 };
const GAME: ChatGameView = { class: "grid", set: "four", your_seat: 2, pending: null,
  board: { seq: 9, state: { grid: { cells: Object.fromEntries(Object.entries(FOUR).map(([id, seat]) => [id, { seat, piece: "O" }])), claim: null, rules: "four" } }, turn: 2, score: {}, expires_at: null } };
// w3 chat-game-offer: Nino offers chess in this talk, nothing answered yet (the proposal's card, «Not now» and «Play»)
const OFFER: ChatGameView = { class: "grid", set: "chess", your_seat: 2, board: null, pending: { id: "offer-stand", kind: "game", class: "grid", set: "chess", mine: false } };
const gameActions = { onPropose: none, onAnswer: none, onMove: none, onResign: none, onRematch: none, onHide: none };

export type ChatStandPane = "chat" | "chat-over" | "chat-more" | "chat-game" | "chat-keys" | "chat-safety" | "chat-game-offer" | "chat-game-pick" | `chat-game-${string}`;

// T-074: /stand/chat from the desktop width (--bp-desktop, followed on resize as App's useWide) is the talks' shell: the menu, the talks'
// list with Nino lit at its side and the talk's pane, all in the one <main data-screen="chat"> (Inbox's frame with data-beside).
// the rows' bar is read off the real clock (Inbox's ringOf(c, now())), so the expiry is the wall time plus the minutes left, not the frame's NOW
export const talksAt = (t: number, over: boolean): TalkRow[] => [
  over ? { kind: "chat", id: "chat-stand", name: "Nino", age: 27, state: "ended", chat_expires_at: t } : { kind: "chat", id: "chat-stand", name: "Nino", age: 27, state: "open", chat_expires_at: t + 38 * 60, my_span: 60, last_activity_at: AT + 300 },
  { kind: "chat", id: "chat-stand-2", name: "Mariam", age: 31, state: "open", chat_expires_at: t + 52 * 60, my_span: 60, last_activity_at: AT - 20 * 60 },
  { kind: "chat", id: "chat-stand-3", name: "Giorgi", age: 29, state: "open", chat_expires_at: t + 17 * 60, my_span: 60, last_activity_at: AT - 55 * 60 },
  { kind: "chat", id: "chat-stand-4", name: "Elena", age: 36, state: "open", chat_expires_at: t + 13 * 60, my_span: 60, last_activity_at: AT - 58 * 60 },
  { kind: "chat", id: "chat-stand-5", name: "David", age: 44, state: "ended", chat_expires_at: t },
  { kind: "chat", id: "chat-stand-6", name: "Anna", age: 30, state: "ended", chat_expires_at: t },
];

function ChatShell({ pane, over }: { pane: ReactNode; over: boolean }) {
  const rows = useMemo(() => talksAt(Math.floor(Date.now() / 1000), over), [over]);
  const list = (
    <div className="rw-talks-side">
      <Top title={say("app.talks.title")}><Round kind="help" label={say("app.help.label")} onClick={none} /></Top>
      <TalksList rows={rows} error={null} selectedId="chat-stand" place="side" actions={{ onOpenMatch: none, onOpenChat: none, onLikes: none }} />
    </div>
  );
  return (
    <RwScreen name="chat" title="Nino" tab="chats" sub onTab={none} data-beside="" aside={list} asideSide="start" asideLabel={say("app.talks.title")}>
      <section className="k-ch-stage" data-slot="game-stage" data-testid="game-stage" />
      {pane}
    </RwScreen>
  );
}

export function ChatStand({ pane }: { pane: ChatStandPane }) {
  const desk = useMinWidth("--bp-desktop");
  const base = standView(pane === "chat-over");
  // the node's safety code is five groups of four digits (Chat.tsx SafetyScreen)
  const view: ChatView = pane === "chat-keys" ? { ...base, askedByPeer: true } : pane === "chat-safety" ? { ...base, safety: "4821 0937 5564 1208 7390" } : base;
  // the pane's game, if it is one: the position of its set, the offer of chess, or no game yet (the picker)
  const position = pane === "chat-game" ? GAME : pane === "chat-game-offer" ? OFFER : pane === "chat-game-pick" ? null
    : pane.startsWith("chat-game-") ? STAND_GAMES[pane.slice("chat-game-".length)] : undefined;
  const game = position === undefined ? undefined
    : <ChatGamePane chatId="chat-stand" view={position} stage={stageOf(position)} peer="Nino" me="you" busy={false} error={null} actions={gameActions} />;
  const actions = { onBack: none, onSend: async () => false, onResend: none, onMore: none, onSafety: none, onGame: none };
  const menu = pane === "chat-more" ? (
    <ChatMenu span={view.span} busy={false} waitingForPeer={false}
      actions={{ onClose: none, onSpan: none, onGame: none, onSafety: none, onRekey: none, onEnd: none, onBlock: none }} />
  ) : undefined;
  if (pane !== "chat-safety" && desk) return <ChatShell over={base.over} pane={<ChatPane view={view} now={NOW} game={game} menu={menu} actions={actions} frame="pane" />} />;
  return <ChatPane view={view} now={NOW} game={game} menu={menu} actions={actions} alone={pane === "chat-safety"} />;
}
