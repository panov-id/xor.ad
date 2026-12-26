// T-074: /stand/chat from the desktop width draws the talks' shell (the menu, the talks' list with Nino lit, the talk's pane) in the one
// <main data-screen="chat">; the phone and the tablet keep the screen. Checked on the source (node:test over .ts, no DOM, as chat-game-page.test.ts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const stand = read("./chat-stand.tsx");
const shell = stand.slice(stand.indexOf("function ChatShell"), stand.indexOf("export function ChatStand"));
const body = stand.slice(stand.indexOf("export function ChatStand"));

test("the shell is one main[data-screen=chat] holding the menu, the list with Nino lit and the pane", () => {
  assert.match(shell, /<RwScreen name="chat" /, "the shell is not the one main[data-screen=chat]");
  assert.match(shell, /<TalksList [^>]*selectedId="chat-stand"/, "the list does not light Nino's row");
  assert.match(shell, /\{pane\}/, "the pane is not inside the shell");
  assert.match(shell, /tab="chats" sub [^\n]*aside=\{list\} asideSide="start"/, "the shell has no menu, or the list does not stand before the pane");
  assert.doesNotMatch(shell, /<main/, "a nested main");
  assert.match(stand, /name: "Nino"[^\n]*\n\s*\{ kind: "chat"/, "the list has no rows beside Nino's");
});

// T-082.7.12: the game panes too — in the app the talk's board stands in the pane beside the talk
test("every pane but the safety code's takes the shell at the desktop width, with the pane frame; the width is followed (useMinWidth)", () => {
  assert.match(body, /const desk = useMinWidth\("--bp-desktop"\);/, "the width is not followed on resize");
  assert.match(body, /if \(pane !== "chat-safety" && desk\) return <ChatShell [^\n]*pane=\{<ChatPane [^>]*game=\{game\}[^>]*frame="pane" \/>\} \/>;/, "a game on the stand is shot over the whole window, not where the app has it");
  assert.match(body, /return <ChatPane view=\{view\} now=\{NOW\} game=\{game\} menu=\{menu\} actions=\{actions\} alone=/, "the screen frame (390, 820) is changed");
});

test("rw-talks.css: a board takes the pane, the talk is a panel beside it, the list goes", () => {
  const css = read("./rw-talks.css");
  assert.match(css, /\.rw-pane:has\(> \.k-ch-stage\[data-on\]\) \{ flex-direction: row; \}/, "the board and the talk do not stand beside each other");
  assert.match(css, /\.rw-pane:has\(> \.k-ch-stage\[data-on\]\) > \.rw-talks-pane \{ flex: none; width: var\(--rw-aside\);/, "the talk beside a board is not the side panel");
  assert.match(css, /\.rw-frame:has\(> \.rw-pane > \.k-ch-stage\[data-on\]\) > \.rw-aside \{ display: none; \}/, "the list squeezes the board");
});
