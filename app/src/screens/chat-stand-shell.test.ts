// T-074: /stand/chat from the desktop width draws sheet 113's shell (the rail, the talks' list with Nino lit, the talk's pane) in the one
// <main data-screen="chat">; the phone and the tablet keep the screen. Checked on the source (node:test over .ts, no DOM, as chat-game-page.test.ts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const stand = read("./chat-stand.tsx");
const shell = stand.slice(stand.indexOf("function ChatShell"), stand.indexOf("export function ChatStand"));
const body = stand.slice(stand.indexOf("export function ChatStand"));

test("the shell is one main[data-screen=chat] holding the rail, the list with Nino lit and the pane", () => {
  assert.match(shell, /<Screen name="chat" /, "the shell is not the one main[data-screen=chat]");
  assert.match(shell, /<TalksList [^>]*selectedId="chat-stand"/, "the list does not light Nino's row");
  assert.match(shell, /\{pane\}/, "the pane is not inside the shell");
  assert.match(shell, /<TabBar active="chats"/, "the shell has no rail");
  assert.doesNotMatch(shell, /<main/, "a nested main");
  assert.match(stand, /name: "Nino"[^\n]*\n\s*\{ kind: "chat"/, "the list has no rows beside Nino's");
});

// T-082.7.12: the game panes too — in the app the talk's board stands in the column between the list and the talk
test("/stand/chat and the game panes take the shell at the desktop width, with the pane frame; the width is followed (useMinWidth)", () => {
  assert.match(body, /const desk = useMinWidth\("--bp-desktop"\);/, "the width is not followed on resize");
  assert.match(body, /if \(\(pane === "chat" \|\| game\) && desk\) return <ChatShell pane=\{<ChatPane [^>]*game=\{game\}[^>]*frame="pane" \/>\} \/>;/, "a game on the stand is shot over the whole window, not where the app has it");
  assert.match(body, /<ChatPane view=\{view\} now=\{NOW\} game=\{game\} actions=\{actions\} \/>/, "the screen frame (390, 820) is changed");
});

test("wide.css gives the chat main the inbox's three panes", () => {
  const css = read("../../tokens/wide.css");
  assert.match(css, /\.k-screen\[data-screen="chat"\]\[data-beside\] \.k-ch-pane \{/, "no pane place for the chat main");
  assert.match(css, /\.screen\.k-screen\[data-screen="chat"\]\[data-beside\] > \.k-col \{/, "no column rule for the chat main");
});
