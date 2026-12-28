// The search over «Me → Language» (lang-search.ts), T-090.10.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findLangs } from "./lang-search.ts";
import { languageWord } from "../../i18n/names.ts";

const OWN: Record<string, string> = { ru: "Русский", el: "Ελληνικά", ro: "Română", de: "Deutsch", az: "Azərbaycanca" };
const all = Object.keys(OWN), find = (q: string, page = "ru") => findLangs(q, all, (l) => OWN[l], (l) => languageWord(page, l));

test("nothing typed lists every language, in the same order", () => {
  assert.deepEqual(find(""), all);
  assert.deepEqual(find("   "), all);
});

test("a language is found by its own name, by its name in the page's language and by its code", () => {
  assert.deepEqual(find("deu"), ["de"]);
  assert.deepEqual(find("немец"), ["de"]);
  assert.deepEqual(find("greek", "en"), ["el"]);
  assert.deepEqual(find("az"), ["az"]);
});

test("case and accents do not matter; what is no language finds none", () => {
  assert.deepEqual(find("ROMANA"), ["ro"]);
  assert.deepEqual(find("ελληνικα"), ["el"]);
  assert.deepEqual(find("zzz"), []);
});
