// The redesign's words (rw-<section>.ts): every word in every language the app offers, and every word a screen asks for is there.
// The app's older check (scripts/design/app-i18n-keys.py) reads i18n.ts and keys app.*; these are rw.*.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { type Dicts, makeSay } from "../i18n-core.ts";
import { RW } from "./rw.ts";

const names = (dir: string) => readdirSync(new URL(dir, import.meta.url)).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2));
const web = names("../../../web/src/locales/"), LANGS = names("../../../depth/ink/locales/").filter((l) => web.includes(l)).sort();
const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
const FORM = /\.(zero|one|two|few|many|other)$/;   // a counted form: each language writes the forms its Intl.PluralRules has

function faults(rw: Record<string, Dicts>): string[] {
  const out: string[] = [];
  for (const [section, dicts] of Object.entries(rw)) {
    const have = Object.keys(dicts).sort();
    if (have.join() !== LANGS.join()) out.push(`rw-${section}.ts: languages ${have.join()}, the app offers ${LANGS.join()}`);
    const all = new Set(Object.values(dicts).flatMap((d) => Object.keys(d)));
    for (const key of all) {
      if (!key.startsWith(`rw.${section}.`)) out.push(`rw-${section}.ts: ${key} does not start with rw.${section}.`);
      const ru = dicts.ru?.[key];
      for (const lang of LANGS) {
        const word = dicts[lang]?.[key];
        if (word === undefined) { if (!FORM.test(key)) out.push(`rw-${section}.ts: ${lang} has no ${key}`); }
        else if (!word.trim()) out.push(`rw-${section}.ts: ${lang} ${key} is empty`);
        else if (ru !== undefined && !FORM.test(key) && holes(word) !== holes(ru)) out.push(`rw-${section}.ts: ${lang} ${key} fills {${holes(word)}}, ru {${holes(ru)}}`);
      }
    }
  }
  return out;
}

test("every redesign word is in all the languages of the app, not empty, with the same {values}", () => {
  assert.equal(LANGS.length, 17, LANGS.join());
  assert.deepEqual(faults(RW), []);
});

test("the check goes red: a language left out, a word left out, an empty one, a lost {n}, a foreign key", () => {
  const good = Object.fromEntries(LANGS.map((l) => [l, { "rw.x.a": "{n} a" }]));
  assert.deepEqual(faults({ x: good }), []);
  const { ka: _, ...noKa } = good;
  assert.match(faults({ x: noKa }).join("\n"), /languages .*\n.*ka has no rw\.x\.a/);
  assert.match(faults({ x: { ...good, de: {} } }).join(), /de has no rw\.x\.a/);
  assert.match(faults({ x: { ...good, de: { "rw.x.a": " " } } }).join(), /de rw\.x\.a is empty/);
  assert.match(faults({ x: { ...good, de: { "rw.x.a": "a" } } }).join(), /de rw\.x\.a fills \{\}, ru \{n\}/);
  assert.match(faults({ y: good }).join(), /does not start with rw\.y\./);
});

/** Words that are honestly the same as the Russian or the English one: «Кабинет» is a Kazakh word too. */
const SAME: Record<string, string[]> = { "rw.entry.here": ["be", "uk"], "rw.offers.cabinet": ["kk", "ky", "ro", "tg"], "rw.spots.your_phrase": ["be", "uk"], "rw.tables.hall": ["uk"], "rw.tables.my_table": ["be"] };
const SCRIPT: Record<string, RegExp> = { el: /\p{Script=Greek}/u, hy: /\p{Script=Armenian}/u, ka: /\p{Script=Georgian}/u,
  ...Object.fromEntries(["be", "kk", "ky", "tg", "uk"].map((l) => [l, /\p{Script=Cyrillic}/u])) };
function untranslated(rw: Record<string, Dicts>): string[] {
  const out: string[] = [], bare = (x = "") => x.trim().toLowerCase();
  for (const dicts of Object.values(rw)) for (const lang of LANGS.filter((l) => l !== "ru" && l !== "en")) for (const [key, word] of Object.entries(dicts[lang] ?? {})) {
    const letters = word.replace(/\{\w+\}|\b(sosed|neighbro|xor|PIN|QR)\b/gi, " ").match(/\p{L}{2,}/gu) ?? [];
    if (letters.length === 0) continue;
    if ([dicts.ru?.[key], dicts.en?.[key]].some((x) => bare(x) === bare(word)) && !SAME[key]?.includes(lang)) out.push(`${lang} ${key} is not translated: «${word}»`);
    const own = SCRIPT[lang] ?? /\p{Script=Latin}/u;
    if (!letters.some((w) => own.test(w))) out.push(`${lang} ${key} is not in its own letters: «${word}»`);
    if (SCRIPT[lang]?.source !== SCRIPT.uk.source && /\p{Script=Cyrillic}/u.test(word)) out.push(`${lang} ${key} has Russian letters: «${word}»`);
  }
  return out;
}

test("every redesign word is translated: not the Russian or the English one left in its place", () => {
  assert.deepEqual(untranslated(RW), []);
  const x = (de: string, ka: string) => untranslated({ x: { ru: { "rw.x.a": "Стол" }, en: { "rw.x.a": "Table" }, de: { "rw.x.a": de }, ka: { "rw.x.a": ka } } });
  assert.deepEqual(x("Tisch", "მაგიდა"), []);
  assert.match(x("Table", "მაგიდა").join(), /de rw\.x\.a is not translated/);
  assert.match(x("Tisch стол", "მაგიდა").join(), /de rw\.x\.a has Russian letters/);
  assert.match(x("Tisch", "Tisch").join(), /ka rw\.x\.a is not in its own letters/);
});

/** the rw.* words a source asks for: say("…"), label("…"), sayCount("…") and words("…") */
const asked = (src: string) => [...src.matchAll(/\b(?:say|label|sayCount|words)\(\s*["'`](rw\.[a-z_.0-9]+)(\$\{)?/g)].map((m) => ({ key: m[1], start: m[2] !== undefined }));
const known = new Set(Object.values(RW).flatMap((d) => Object.keys(d.ru)));
const missing = (src: string) => asked(src).filter(({ key, start }) => (start ? ![...known].some((k) => k.startsWith(key)) : !known.has(key))).map((a) => a.key);

test("every rw.* word the screens ask for is written; the check goes red on one that is not", () => {
  const files = (readdirSync(new URL("../", import.meta.url), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));
  assert.ok(files.length > 100, `read ${files.length} files`);
  let n = 0;
  for (const f of files) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    n += asked(src).length;
    assert.deepEqual(missing(src), [], `app/src/${f}`);
  }
  assert.ok(n > 0, "no rw.* word is asked for at all: the pattern sees nothing");
  assert.deepEqual(missing('say("rw.common.nowhere")'), ["rw.common.nowhere"]);
});

test("say() reads the redesign's words: i18n.ts puts every section in, over the app's own", () => {
  const src = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.match(src, /makeSay\(LANG, \[depth, web, APP, \.\.\.Object\.values\(RW\)\]\)/);
  const inFiles = readdirSync(new URL("./", import.meta.url)).filter((f) => /^rw-\w+\.ts$/.test(f)).map((f) => f.slice(3, -3)).sort();
  assert.deepEqual(Object.keys(RW).sort(), inFiles, "a file of words is not in rw.ts");
  assert.equal(makeSay("ka", Object.values(RW))("rw.common.again"), RW.common.ka["rw.common.again"]);
});
