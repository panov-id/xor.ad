// The talk at every width is one drawing (redesign, talks.html chat): the head, the phrase it began with, the lines, the foot. Source reading,
// as the app's other shell tests.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const chat = readFileSync(new URL("../screens/Chat.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../screens/rw-talks.css", import.meta.url), "utf8");

test("the talk: its head's handles, the phrase it began with, the live lines and the foot, one drawing for the screen and the pane", () => {
  for (const id of ["chat-help", "starter-chip", "lines"]) assert.ok(chat.includes(`="${id}"`), `no ${id}`);
  for (const id of ["chat-back", "chat-ring", "chat-more"]) assert.ok(chat.includes(`own ? "${id}"`), `no ${id} in the talk's own head`);
  const talk = chat.slice(chat.indexOf("  const talk = ("), chat.indexOf("/** The conversation held for the screen's life"));
  assert.match(talk, /\{over \? ended : <>\{lines\}\{foot\}<\/>\}/, "the talk lost its lines or its foot, or a talk that is over keeps them");
  assert.equal(talk.split("{talk}</").length - 1, 2, "the screen and the pane do not draw the same talk");
  assert.match(talk, /<SafetyScreen [^\n]*\{menu\}\{sheet\}<\/div>/, "the menu and the safety code have no layer");
  assert.doesNotMatch(chat, /nd4\/(?!screens\/ad-box)/, "an archive's drawing is back");
});

test("the lines sit on the foot, a new one comes in sight, and what opens over the talk hides it without taking it off", () => {
  assert.match(css, /\.rw-talks-list > :first-child \{ margin-top: auto; \}/, "few lines hang at the top");
  assert.match(css, /\.rw-talks-deep:has\(~ \.k-ch-over > :is\(\.rw-talks-page, \.k-ch-full\)\) \{ visibility: hidden; \}/, "the talk shows through a page over it");
  assert.match(chat, /if \(list\.current && atEnd\.current\) list\.current\.scrollTop = list\.current\.scrollHeight;/, "a new line comes below the edge");
  assert.match(chat, /new ResizeObserver\(\(\) => \{ size\.current = sizeOf\(el\); if \(atEnd\.current\) el\.scrollTop = el\.scrollHeight; \}\);\s*ro\.observe\(el\);/, "a list made lower by a board or a card loses its last line");
  assert.match(chat, /if \(size\.current === sizeOf\(el\)\) atEnd\.current = /, "a scroll that came from the new size says the reader left the end");
});
