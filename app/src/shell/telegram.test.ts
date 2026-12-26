// In Telegram only 18+ (owner 05.11.2026). Registration and the entry are driven live by scripts/flow/telegram-shell.mjs;
// the age's edit is read from the source here, as the app has no DOM test library.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const edit = readFileSync(new URL("../screens/me/EditName.tsx", import.meta.url), "utf8");

test("the age's edit in Telegram: under 18 cannot be saved and says why", () => {
  assert.match(edit, /const youngHere = youngInTelegram\(age\)/, "the profile page does not ask about Telegram");
  assert.match(edit, /const ageChanged = [^;]*&& !youngHere;/, "under 18 can be saved in Telegram");
  assert.match(edit, /error=\{youngHere \? say\("app\.telegram\.young"\)/, "the refusal says nothing");
});

// T-090: a person of 15 inside Telegram is told by the name card, as every screen of the entry; not by a bare line
test("the entry of a person under 18 in Telegram stands on the name card and is read aloud", () => {
  const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  assert.match(app, /if \(tgYoung\) return .*<NameCard line=\{<p className="rw-lead" role="alert" data-testid="telegram-young">/);
});
