// Screen 138 departure-1 (owner 04.12 and 29.11): the head says «Almost everything comes along», not «Everything»; the screen
// names what does not move by the move's code (tasks/T-012 notes: message history, the PIN, what lives only in the device's
// localStorage); the safety codes (keys) are not in that list — they stay (OWNER_DECISIONS_RU.md:13).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const i18n = read("../i18n.ts");
const entries = (key: string) => [...i18n.matchAll(new RegExp(`"${key.replace(/\./g, "\\.")}": "([^"]*)"`, "g"))].map((m) => m[1]);

test("138: the head is «Почти всё переедет с вами.» / «Almost everything comes along.», the old lines are gone", () => {
  const [ru, en] = entries("app.move.head_line");
  assert.ok(ru?.startsWith("Почти всё переедет с вами. После переноса это устройство вас забудет."), `ru: ${ru}`);
  assert.ok(en?.startsWith("Almost everything comes along. "), `en: ${en}`);
  assert.doesNotMatch(i18n, /Всё переедет с вами|Everything comes along/);
});

test("138: «does not move» is on the screen — message history, PIN, the device's own settings; no safety codes in it", () => {
  const dep = read("./Departure.tsx");
  const rows = /data-testid="move-what">([^]*?)<\/div>/.exec(dep)?.[1] ?? "";
  assert.match(rows, /testid="move-row-stays" icon=\{[^]*?\} name=\{say\("app\.move\.row_stays_name"\)\} value=\{say\("app\.move\.row_stays"\)\}/, "Departure.tsx: no «does not move» row");
  const [ruName, enName] = entries("app.move.row_stays_name"), [ru, en] = entries("app.move.row_stays");
  assert.ok(ruName && enName && ru && en, "app.move.row_stays(_name) is not in both dictionaries");
  assert.match(ru, /истори/i); assert.match(ru, /ПИН/); assert.match(ru, /на этом устройстве|на устройстве/);
  assert.match(en, /history/i); assert.match(en, /PIN/); assert.match(en, /device/);
  assert.doesNotMatch(`${ru} ${en}`, /ключ|коды безопасности|safety code|keys/i, "the safety codes stay — they are not in the «does not move» list");
});
