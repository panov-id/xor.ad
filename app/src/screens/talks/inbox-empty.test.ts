// No talks yet (redesign, talks.html inbox): the sign, the words and the button that leads to the feed; a list that did not come (inbox-error) asks again.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const inbox = read("./Inbox.tsx");

test("the empty talks list says why and its button opens the feed", () => {
  const none = inbox.slice(inbox.indexOf("if (rows?.length === 0) return ("), inbox.indexOf("    <Fill>\n"));
  assert.match(none, /<Fill mid [^>]*data-testid="quiet"/, "the crowd finds the empty list by this mark");
  for (const part of ['<Orb icon="talks"', 'say("web.inbox.empty")', 'say("app.talks.empty_line")', 'say("app.talks.empty_line2")']) assert.ok(none.includes(part), `the empty list lost ${part}`);
  assert.match(none, /onClick=\{onFeed\} data-testid="talks-empty-go"/, "the empty list has no button to the feed");
  assert.match(inbox, /onFeed: \(\) => onTab\("feed"\)/, "the button does not lead to the feed");
  assert.doesNotMatch(inbox, /talks-(?:empty|list)\.gen/, "the archive's drawing is back");
});

test("a list that did not come is said aloud and read once more by its button", () => {
  assert.match(inbox, /if \(error && !rows\?\.length\) return \(/, "a failure over a list already read takes the list away");
  assert.match(inbox, /role="alert" data-testid="error">\s*<Orb icon="alert"/, "the failure is not said aloud");
  assert.match(inbox, /onClick=\{onAgain\} data-testid="talks-again"/, "no second try");
  assert.match(inbox, /read\.current = load;/, "the second try reads nothing");
  assert.match(inbox, /onAgain=\{again\} place=\{opened \? "side" : "screen"\}/, "the talks' screen hands no second try");
});
