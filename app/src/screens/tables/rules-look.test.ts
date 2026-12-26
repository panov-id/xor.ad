// docs/newdesign4 screens 161…254: every game the app has (read from depth/core/new_table.ts, so a new game without rules
// fails here) has the archive's short and full rules (nd4/screens/rules.gen.tsx), and the Russian words match the English
// index for index (rules-ru.ts). Table.tsx opens them from «Rules» on screen 160.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RULES_RU } from "./rules-ru.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("rules 161…254: every game has its short and full rules, in English and Russian alike", () => {
  const games = [...read("../../../../depth/core/new_table.ts").matchAll(/\{ id: "([a-z]+)", klass:/g)].map((m) => m[1]);
  assert.equal(games.length, 12, "the list of games was not read from new_table.ts");
  const gen = read("../../nd4/screens/rules.gen.tsx");
  const en = Object.fromEntries([...gen.matchAll(/^ {2}"([a-z]+\.(?:short|full))": (\[.*\]),$/gm)].map((m) => [m[1], JSON.parse(m[2]) as string[]]));
  for (const g of games) {
    assert.match(gen, new RegExp(`^  ${g}: \\{ short: RulesShort_${g}, full: RulesFull_${g} \\},$`, "m"), `${g} has no rules screens`);
    for (const k of ["short", "full"]) {
      const key = `${g}.${k}`;
      assert.ok(en[key]?.length, `${key} has no English words`);
      assert.equal(RULES_RU[key]?.length, en[key].length, `${key}: the Russian words do not match the English ones`);
    }
  }
  assert.doesNotMatch(gen.split("RULES_EN")[2] ?? "", /Take turns joining|Full rules with pictures/, "archive text left inside the rules markup");
});

test("Table.tsx: «Rules» opens the short rules, their link the full ones, «back» steps back", () => {
  const src = read("./Table.tsx");
  assert.match(src, /onRules=\{\(\) => setRules\("short"\)\}/, "«Rules» opens nothing");
  assert.match(src, /<Short t=\{words\} onFull=\{\(\) => setRules\("full"\)\} \/>/, "the short rules do not lead to the full ones");
  assert.match(src, /<Top [^\n]*onBack=\{\(\) => setRules\(rules === "full" \? "short" : false\)\} backTestid="rules-back"/, "«back» does not step full → short → table");
  assert.match(src, /const words = rulesWords\(`\$\{game\.id\}\.\$\{rules\}`\);/, "the page does not take its words from rules.tsx");
  assert.match(read("./rules.tsx"), /rulesWords = [^\n]*\(LANG === "ru" \? RULES_RU : RULES_EN\)\[key\]/, "the Russian words are not used");
});

// review panel 11.11.2026: Table.tsx:220 reads RULES_EN[`${game.id}.${rules}`]! for any game RULES knows; every key of
// RULES (read from the generated file, so a new one fails) needs both word lists in both languages
test("rules: every game in RULES has English and Russian words for its short and full rules", () => {
  const gen = read("../../nd4/screens/rules.gen.tsx");
  const block = gen.slice(gen.indexOf("export const RULES:"));
  const keys = [...block.slice(0, block.indexOf("};")).matchAll(/^ {2}([a-z]+): \{/gm)].map((m) => m[1]);
  assert.ok(keys.length >= 12, `RULES was not read: ${keys.length} games`);
  const en = new Set([...gen.matchAll(/^ {2}"([a-z]+\.(?:short|full))": \[/gm)].map((m) => m[1]));
  for (const g of keys) for (const k of ["short", "full"]) {
    assert.ok(en.has(`${g}.${k}`), `${g}.${k}: RULES opens it, RULES_EN has no words (Table.tsx would read undefined)`);
    assert.ok(RULES_RU[`${g}.${k}`]?.length, `${g}.${k}: RULES opens it, RULES_RU has no words`);
  }
});
