// Every 409 the node gives a profile edit (relay/node/src/routes/profile.ts) is a choice the person made
// (age down, age over 20 → 21, a frozen name): each one has words in both clients and in the en/ru
// dictionaries. The set is read from the node, so a new 409 without words fails here.
// Origin: age_step_up (security plan row 9, review panel 17.11.2026) reached the screen as a bare status.
// scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

test("every 409 of a profile edit has words in app, web and the en/ru dictionaries", () => {
  const node = read("relay/node/src/routes/profile.ts");
  const codes = [...new Set([...node.matchAll(/refuse\("([a-z_]+)",[^;]*?,\s*409\)/gs)].map((m) => m[1]))];
  assert.ok(codes.length >= 3, `the node's 409 set was not read (${codes.join(", ")})`);
  const clients = { app: read("app/src/screens/me/EditName.tsx"), web: read("web/src/api/me.ts") };
  const dict = { en: JSON.parse(read("depth/ink/locales/en.json")), ru: JSON.parse(read("depth/ink/locales/ru.json")) };
  for (const code of codes) {
    for (const [name, src] of Object.entries(clients)) {
      const m = src.match(new RegExp(`"${code}"\\) return say\\("([a-zA-Z.]+)"`));
      assert.ok(m, `${name} has no words for the node's ${code}`);
      for (const [lang, d] of Object.entries(dict)) assert.ok(d[m[1]], `${lang}.json has no ${m[1]} (${code}, ${name})`);
    }
  }
});
