// Screen 108 comes from the archive; the marks the crowd walks by stay on it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the talks list draws the archive's screen 108 and keeps the crowd's marks", () => {
  const gen = read("../../nd4/screens/talks-list.gen.tsx");
  assert.match(gen, /^\/\/ generated from .*kypros-phone\.html screen 108/, "the file is not generated from the archive");
  for (const mark of ["open-chat", "open-match", "chat-ring"]) assert.ok(gen.includes(`"${mark}"`), `no mark ${mark}`);
  const inbox = read("./Inbox.tsx");
  for (const part of ["<TalkRowView ", "<Chip ", "<TalksLabel "]) assert.ok(inbox.includes(part), `the list does not draw ${part}`);
  for (const mark of ['"matches"', '"match"', '"chats"', '"chat"']) assert.ok(inbox.includes(`data-testid=${mark}`), `no mark ${mark}`);
  assert.match(inbox, /current=\{c\.id === selectedId/, "the wide layout's open talk is not lit");
  assert.match(gen, /tabIndex=\{p\.off \? -1 : 0\}/, "a row that opens nothing stays in the Tab order");
  assert.ok(inbox.includes("<TalksHead"), "the head is not the archive's");
  assert.doesNotMatch(inbox, /k-tk-ring|k-tk-face|k-tk-who|k-tk-offers/, "the hand-typed row is back");
});

test("talks tour: «?» in the head, three steps from HELP_tours.md in both languages", () => {
  const inbox = readFileSync(new URL("./Inbox.tsx", import.meta.url), "utf8");
  assert.ok(inbox.includes('<TalksHead help={() => setTour(true)}'), "the head's «?» is not wired");
  const i18n = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const n of [1, 2, 3]) for (const k of ["title", "text"]) assert.equal(i18n.split(`"app.tour.talks.${n}.${k}"`).length - 1, 2, `app.tour.talks.${n}.${k} is not in ru and en`);
  for (const line of ["You both liked", "Say hi before the phrase fades.", "The line shows when it fades.", "New message"]) assert.ok(i18n.includes(line), `not the archive's words: ${line}`);
});
