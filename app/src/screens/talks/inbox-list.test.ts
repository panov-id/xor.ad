// The talks' list in the redesign (talks.html inbox-chats, inbox-match); the marks the crowd walks by stay on it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the talks list draws the redesign's chips and cards and keeps the crowd's marks", () => {
  const inbox = read("./Inbox.tsx");
  for (const mark of ["matches", "match", "chats", "chat", "open-chat", "open-match", "chat-ring", "chat-time", "chat-line", "chat-new"]) assert.ok(inbox.includes(`data-testid="${mark}"`), `no mark ${mark}`);
  for (const part of ["<TalkItem ", "<OfferItem ", "<Tile ", "<Life wide left={ring.share}"]) assert.ok(inbox.includes(part), `the list does not draw ${part}`);
  assert.match(inbox, /current=\{c\.id === selectedId/, "the wide layout's open talk is not lit");
  assert.match(inbox, /aria-disabled=\{off \|\| undefined\} tabIndex=\{off \? -1 : undefined\}/, "a row that opens nothing stays in the Tab order");
  assert.match(inbox, /<RwScreen name="inbox" title=\{title\} tab="chats" onTab=\{onTab\}/, "the talks are not a tab screen of the frame");
  assert.doesNotMatch(inbox, /<TabBar|<Rail/, "a second menu stands beside the frame's");
  // the list has the pane with no talk open and its side with one; the talks opened keep their place in the tree, or they would mount anew
  assert.match(inbox, /aside=\{opened \? <div [^\n]*ref=\{side\}>\{list\}<\/div> : <TalksHow \/>\} asideSide=\{opened \? "start" : "end"\}/, "the list does not stand at the side of an open talk");
  assert.match(inbox, /\n {6}\{!opened && list\}\n[\s\S]*\n {6}\{beside\}\n/, "the list is drawn twice, or the open talks hang on a condition");
  assert.match(inbox, /if \(opened && \(document\.activeElement === null \|\| document\.activeElement === document\.body\)\) side\.current\?\.querySelector<HTMLElement>\('\[aria-current="true"\]'\)\?\.focus\(/, "the row pressed is drawn anew and the focus is lost");
});

test("beside the feed a talk read in this tab shows its last line, not what the system said; the list hands them on", () => {
  assert.match(read("./Inbox.tsx"), /last=\{beside \? held\?\.get\(c\.id\)\?\.filter\(\(l\) => !l\.system && !l\.extra\)\.at\(-1\)\?\.text : undefined\}/, "the panel lost the last line");
  assert.match(read("./TalksPane.tsx"), /place="beside" held=\{held\}/, "the panel hands no lines to the list");
});

test("talks tour: «?» in the head, three steps from HELP_tours.md in both languages", () => {
  const inbox = readFileSync(new URL("./Inbox.tsx", import.meta.url), "utf8");
  assert.ok(inbox.includes('<Round kind="help" label={say("app.help.label")} onClick={() => setTour(true)} data-testid="talks-help" />'), "the head's «?» is not wired");
  const i18n = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const n of [1, 2, 3]) for (const k of ["title", "text"]) assert.equal(i18n.split(`"app.tour.talks.${n}.${k}"`).length - 1, 2, `app.tour.talks.${n}.${k} is not in ru and en`);
  for (const line of ["You both liked", "Say hi before the phrase fades.", "The line shows when it fades.", "New message"]) assert.ok(i18n.includes(line), `not the archive's words: ${line}`);
});
