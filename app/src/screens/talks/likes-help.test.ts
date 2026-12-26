// T-046: the likes screens (49/50): the title word, the live «?» and the help sheet «How it works».
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("T-046.1 the likes title is «Лайкнутое» / «Liked»; the card button «Я в деле» stays", () => {
  const i = read("../../i18n.ts");
  assert.match(i, /"app\.likes\.title": "Лайкнутое"/, "i18n.ts: ru likes title is not «Лайкнутое»");
  assert.match(i, /"app\.likes\.title": "Liked"/, "i18n.ts: en likes title is not «Liked»");
  assert.doesNotMatch(i, /You're in on/, "i18n.ts: the old en title is still there");
  assert.match(i, /"app\.feed\.im_in": "Я в деле"/, "i18n.ts: the card button was touched");
});

test("T-046.3 the «?» on 49/50 opens the help sheet «How it works» (canvas td-oq-49-help): the words are the app's keys, «Got it» closes", () => {
  const likes = read("./Likes.tsx");
  assert.match(likes, /<Round kind="help" label=\{say\("app\.help\.label"\)\} onClick=\{help\} data-testid="likes-help"/, "Likes.tsx: the «?» has no label or opens nothing");
  assert.match(likes, /useLikesHelp/, "Likes.tsx: the sheet is not the shared one");
  const help = read("./likes-help.tsx");
  assert.match(help, /useLayers/, "likes-help.tsx: not opened as a layer");
  for (const k of ["app.help.label", "app.likes.empty_before", "app.likes.empty_after", "app.match.hint", "app.tour.close"]) assert.ok(help.includes(`"${k}"`), `likes-help.tsx: no ${k}`);
  for (const id of ["likes-help-sheet", "likes-help-ok"]) assert.ok(help.includes(`data-testid="${id}"`), `likes-help.tsx: no ${id}`);
  assert.match(help, /<SheetIn title=\{say\("app\.help\.label"\)\} onClose=\{close\}>/, "likes-help.tsx: the title is not app.help.label");
  assert.match(help, /onClick=\{close\}[^>]*data-testid="likes-help-ok"|data-testid="likes-help-ok"[^>]*onClick=\{close\}/, "likes-help.tsx: «Got it» does not close");
  const i = read("../../i18n.ts");
  for (const k of ["app.help.label", "app.likes.empty_before", "app.likes.empty_after", "app.match.hint", "app.tour.close"]) assert.equal(i.split(`"${k}":`).length - 1, 2, `i18n.ts: ${k} is not in both languages`);
});
