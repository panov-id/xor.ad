// T-049.6: «Invite» at my waiting table (screen 172's foot): the button, the sheet of talks and «Share the link». Read from the sources.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("Table.tsx: the waiting table's foot has Invite and its sheet", () => {
  const src = read("./Table.tsx");
  assert.match(src, /data-testid="table-invite"/, "no Invite button");
  assert.match(src, /inviteChats\(/, "the sheet does not list the inbox's chats");
  assert.match(src, /client\.inbox\(\)/, "the talks are not read from the inbox");
  assert.match(src, /inviteText\(say, title, tableLink\(location\.origin, tableId\)\)/, "a chosen talk does not get the invitation text");
  assert.match(src, /onChat\?\.\(/, "the table cannot open a talk");
  assert.match(src, /data-testid="invite-share"/, "no «Share the link»");
  assert.match(src, /navigator\.share\(/, "the link is not shared through the system menu");
  assert.match(src, /navigator\.clipboard\.writeText\(/, "no copy without navigator.share");
  assert.match(src, /catch \{ \/\* the person closed the sheet \*\/ \}/, "closing the system menu is taken as an error");
  assert.match(src, /app\.table\.link_copied/, "the copy says nothing");
});

test("App.tsx: a talk opens with a draft in the entry and on the screen; the table gets the callback", () => {
  const app = read("../../shell/App.tsx");
  assert.match(app, /const openChat = \(row: InboxChatRow, draft\?: string\)/);
  assert.match(app, /row, draft \}, "", pathOf/, "the draft is not in history.state");
  assert.match(app, /setScreen\(\{ at: "chat", row, draft \}\)/, "the draft is not on the screen");
  assert.match(app, /onChat=\{openChat\}/, "Table is not given the talk opener");
});
