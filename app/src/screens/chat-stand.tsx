// The stand's build only (VITE_STAND=1): the conversation pane drawn from a view of its own, the sheet's people and
// lines (w3_chat, w3_chat-over), so the measure (scripts/design/measure-app-w3-chat.mjs) reads the geometry without a
// node's keys or socket. /stand/chat, /stand/chat-over, /stand/chat-more (the «…» sheet open over it) and /stand/chat-game (Nino's four in a
// row, accepted, my move); T-066.5.2: /stand/chat-keys (the peer asks for new keys), /stand/chat-safety (the safety code's screen) and
// /stand/chat-game-offer (Nino offers chess, my answer); T-082.7.12: /stand/chat-game-pick (no game yet, the twelve tiles) and
// /stand/chat-game-<set> (a position of each of the twelve, chat-stand-games.ts); from the desktop width the game panes stand
// in the three-pane shell, as in the app. The real conversation is e2e's (chat paths).
import { useMemo, type ReactNode } from "react";
import type { ChatView } from "@platform/chat/chat_state.ts";
import { ChatPane } from "./Chat";
import { Screen } from "../shell/Screen";
import { TabBar } from "../shell/TabBar";
import { useMinWidth } from "../shell/useMinWidth";
import { TalksHead } from "../nd4/screens/talks-list.gen";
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
    { id: "1", text: "Hey! Saw your sign about the bakery.", mine: false, at: AT + 60 },
    { id: "2", text: "Yes! Is there one open after ten?", mine: true, at: AT + 120, state: "sent" as const },
    { id: "3", text: "The round oven on Leselidze. Best puri around.", mine: false, at: AT + 240 },
    { id: "4", text: "Perfect. Backgammon after?", mine: true, at: AT + 300, state: "sent" as const },
  ];
  return {
    row, lines: over ? lines.slice(0, 2) : lines, status: { key: "web.chat.connected" }, peerAway: false, peerAge: 27, missed: false,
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

// T-074: /stand/chat from the desktop width (--bp-desktop, followed on resize as App's useWide) is sheet 113's shell: the rail, the talks'
// list with Nino lit and the talk's pane, all in the one <main data-screen="chat"> (Inbox's frame with data-beside; wide.css gives it the three panes).
// the rows' ring is read off the real clock (Inbox's ringOf(c, now())), so the expiry is the wall time plus the minutes left, not the frame's NOW
const talksAt = (t: number): TalkRow[] => [
  { kind: "chat", id: "chat-stand", name: "Nino", age: 27, state: "open", chat_expires_at: t + 38 * 60, my_span: 60, last_activity_at: AT + 300 },
  { kind: "chat", id: "chat-stand-2", name: "Mariam", age: 31, state: "open", chat_expires_at: t + 52 * 60, my_span: 60, last_activity_at: AT - 20 * 60 },
  { kind: "chat", id: "chat-stand-3", name: "Giorgi", age: 29, state: "open", chat_expires_at: t + 17 * 60, my_span: 60, last_activity_at: AT - 55 * 60 },
];

function ChatShell({ pane }: { pane: ReactNode }) {
  const rows = useMemo(() => talksAt(Math.floor(Date.now() / 1000)), []);
  return (
    <Screen name="chat" title="Nino" className="k-screen" data-beside="">
      <div className="k-col">
        <TalksHead />
        <TalksList rows={rows} error={null} selectedId="chat-stand" actions={{ onOpenMatch: none, onOpenChat: none, onLikes: none }} />
        <section className="k-ch-stage" data-slot="game-stage" data-testid="game-stage" />
        {pane}
        <TabBar active="chats" onSelect={none} />
      </div>
    </Screen>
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
  if ((pane === "chat" || game) && desk) return <ChatShell pane={<ChatPane view={view} now={NOW} game={game} actions={actions} frame="pane" />} />;
  return (
    <>
      <ChatPane view={view} now={NOW} game={game} actions={actions} />
      {pane === "chat-more" && (
        <ChatMenu span={view.span} busy={false} waitingForPeer={false}
          actions={{ onClose: none, onSpan: none, onGame: none, onSafety: none, onRekey: none, onEnd: none, onBlock: none }} />
      )}
    </>
  );
}
