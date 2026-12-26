// T-048.4/.5: the start screen (160) shows the lot (who moves first) and the window's countdown, from the node's pending.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { startLot, startCount, shouldRefetch, REFETCH_EVERY } from "./table-logic.ts";

const say = (key: string, v?: Record<string, string | number>) => (v ? `${key}:${Object.values(v).join(",")}` : key);
const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const names: Record<number, string> = { 1: "Nikos", 2: "Mia" };
const nameOf = (s: number) => names[s];

test("lot: my seat first is «You start», another seat is «{name} starts», both «chosen at random»", () => {
  assert.deepEqual(startLot({ first: 2 }, 2, nameOf, say), { has: true, a: "app.start.me_first", b: "app.start.random" });
  assert.deepEqual(startLot({ first: 1 }, 2, nameOf, say), { has: true, a: "app.start.first_is:Nikos", b: "app.start.random" });
});

test("lot: no pending, no pending.first (poker) or an unknown seat — empty and has false", () => {
  const none = { has: false, a: "", b: "" };
  assert.deepEqual(startLot(null, 2, nameOf, say), none);
  assert.deepEqual(startLot(undefined, 2, nameOf, say), none);
  assert.deepEqual(startLot({ by: 1 }, 2, nameOf, say), none);
  assert.deepEqual(startLot({ first: 7 }, 2, nameOf, say), none);
});

test("count: seconds left from until and a given now, with the rule; nothing without until", () => {
  assert.deepEqual(startCount({ until: 110 }, 100, say), { has: true, text: "app.start.count:10" });
  assert.deepEqual(startCount({ until: 110 }, 107.4, say), { has: true, text: "app.start.count:3" });
  assert.deepEqual(startCount({ until: 110 }, 110, say), { has: true, text: "app.start.over" });
  assert.deepEqual(startCount({ until: 110 }, 150, say), { has: true, text: "app.start.over" });
  assert.deepEqual(startCount(null, 100, say), { has: false, text: "" });
  assert.deepEqual(startCount({ by: 1 }, 100, say), { has: false, text: "" });
});

test("refetch: at now >= until the table is asked again, then not more often than REFETCH_EVERY", () => {
  assert.equal(shouldRefetch({ until: 110 }, 109, null), false);
  assert.equal(shouldRefetch({ until: 110 }, 110, null), true);
  assert.equal(shouldRefetch({ until: 110 }, 111, 110), false);
  assert.equal(shouldRefetch({ until: 110 }, 110 + REFETCH_EVERY, 110), true);
  assert.equal(shouldRefetch(null, 200, null), false);
});

test("dictionaries: ru and en carry the keys; the rule names «Ready»; no «Starts by itself»", () => {
  const src = read("../../i18n.ts");
  const ru = src.slice(src.indexOf("  ru: {"), src.indexOf("  en: {")), en = src.slice(src.indexOf("  en: {"));
  for (const k of ["me_first", "first_is", "random", "count", "over"]) {
    assert.match(ru, new RegExp(`"app\\.start\\.${k}": "`), `ru lacks app.start.${k}`);
    assert.match(en, new RegExp(`"app\\.start\\.${k}": "`), `en lacks app.start.${k}`);
  }
  assert.match(en, /"app\.start\.me_first": "You start"/);
  assert.match(en, /"app\.start\.first_is": "\{name\} starts"/);
  assert.match(en, /"app\.start\.random": "chosen at random"/);
  assert.match(en, /"app\.start\.count": "[^"]*\{n\}[^"]*Ready[^"]*"/);
  assert.match(ru, /"app\.start\.count": "[^"]*\{n\}[^"]*«Готов»[^"]*"/);
  assert.doesNotMatch(src, /Starts by itself/);
});

test("Table.tsx says the lot and the countdown from the pending and asks the table again when the window is over", () => {
  const t = read("./Table.tsx");
  assert.match(t, /const lot = startLot\(pending, view\.seat, /, "the lot is not the pending's");
  assert.match(t, /\{lot\.has && <p [^\n]*data-testid="start-lot"><b>\{lot\.a\}<\/b> · \{lot\.b\}<\/p>\}/, "who moves first is not said, or an empty line stands without a lot");
  assert.match(t, /const count = startCount\(pending, Date\.now\(\) \/ 1000, say\);/, "the countdown is not the pending's");
  assert.match(t, /\{count\.has && <small role="timer" data-testid="start-count">\{count\.text\}<\/small>\}/, "the countdown is not shown, or stands without a window");
  assert.match(t, /if \(shouldRefetch\(pendingNow, nowSec, lastDue\.current\)\) \{ lastDue\.current = nowSec; void load\(\); \}/, "no refetch at the end of the window");
});
