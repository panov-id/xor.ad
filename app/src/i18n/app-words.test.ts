// The app's own words (T-093): Russian and English in ../i18n.ts, each of the other languages in app/<lang>.json. Every word in every language the
// app offers, translated: not the Russian or the English line put in its place. A word that is honestly the same is named in app-same/<lang>.json.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { Dict } from "../i18n-core.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const names = (dir: string) => readdirSync(new URL(dir, import.meta.url)).filter((f) => /^[a-z]{2}\.json$/.test(f)).map((f) => f.slice(0, 2));
const web = names("../../../web/src/locales/"), LANGS = names("../../../depth/ink/locales/").filter((l) => web.includes(l)).sort();
const OTHERS = LANGS.filter((l) => l !== "ru" && l !== "en");
const json = (p: string): Dict => existsSync(new URL(p, import.meta.url)) ? JSON.parse(read(p)) : {};

/** The two languages of i18n.ts, read as text: the module itself needs Vite (import.meta.glob). */
function shell(src: string): Record<string, Dict> {
  const out: Record<string, Dict> = {};
  let lang = "";
  for (const line of src.split("\n")) {
    const open = line.match(/^ {2}([a-z]{2}): \{$/), word = line.match(/^ {4}("(?:[^"\\]|\\.)+"): ("(?:[^"\\]|\\.)*"),/);
    if (open) out[lang = open[1]] = {};
    else if (/^ {2}\},$/.test(line)) lang = "";
    else if (lang && word) out[lang][JSON.parse(word[1])] = JSON.parse(word[2]);
  }
  return out;
}
const APP = shell(read("../i18n.ts"));

const FORM = /\.(zero|one|two|few|many|other)$/;
/** The lines said with a number, sayCount("app.x", n): each language writes every form its whole numbers take. */
const sources = (readdirSync(new URL("../", import.meta.url), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f)).map((f) => read(`../${f}`)).join("\n");
const COUNTED = [...new Set([...sources.matchAll(/\bsayCount\(\s*"(app\.[a-z_.0-9]+)"/g)].map((m) => m[1]))];
const formsOf = (lang: string) => { const rules = new Intl.PluralRules(lang); return [...new Set(Array.from({ length: 1001 }, (_, n) => rules.select(n)))]; };
const isForm = (key: string) => FORM.test(key) && COUNTED.includes(key.replace(FORM, ""));

const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
/** What is left to translate: without {values}, digits, signs and the names that stay as they are everywhere. */
const wordsOf = (text: string) => text.replace(/\{\w+\}/g, " ").replace(/\b(sosed|sosed\.place|neighbro|neighbro\.place|xor|XOR\.AD|Telegram|PIN|QR|URL|https?|OK|iPhone|iPad|Android|Safari|Chrome)\b/gi, " ").match(/\p{L}+/gu) ?? [];
const SCRIPT: Record<string, RegExp> = { be: /\p{Script=Cyrillic}/u, kk: /\p{Script=Cyrillic}/u, ky: /\p{Script=Cyrillic}/u, tg: /\p{Script=Cyrillic}/u, uk: /\p{Script=Cyrillic}/u,
  el: /\p{Script=Greek}/u, hy: /\p{Script=Armenian}/u, ka: /\p{Script=Georgian}/u };
const scriptOf = (lang: string) => SCRIPT[lang] ?? /\p{Script=Latin}/u;

function faults(lang: string, dict: Dict, same: Dict, ru: Dict, en: Dict): string[] {
  const out: string[] = [], need = Object.keys(ru).filter((k) => !isForm(k));
  for (const base of COUNTED) if (ru[base] !== undefined) for (const form of formsOf(lang)) need.push(`${base}.${form}`);
  for (const key of need) if (dict[key] === undefined) out.push(`${lang} has no ${key}`);
  for (const [key, text] of Object.entries(dict)) {
    const from = ru[key] ?? ru[key.replace(FORM, "")];
    if (from === undefined || (!need.includes(key) && !isForm(key))) { out.push(`${lang} ${key}: the app has no such word`); continue; }
    if (!text.trim()) { if (from.trim()) out.push(`${lang} ${key} is empty`); continue; }   // a step of a tour that has a title only is empty in Russian too
    // a form for one may say it without the number ("one try left")
    if (holes(text) !== holes(from) && !(isForm(key) && holes(text) === holes(from.replace("{n}", "")))) out.push(`${lang} ${key} fills {${holes(text)}}, ru {${holes(from)}}`);
    const words = wordsOf(text);
    if (words.length === 0) continue;
    const known = [ru[key], en[key], from, en[key.replace(FORM, "")]].filter((x) => x !== undefined).map((x) => x.trim().toLowerCase());
    if (known.includes(text.trim().toLowerCase())) { if (!same[key]) out.push(`${lang} ${key} is not translated: «${text}»`); else if (words.length > 3) out.push(`${lang} ${key}: a whole line cannot be the same word: «${text}»`); }
    else if (same[key]) out.push(`${lang} ${key} is in app-same, but it differs`);
    if (!same[key] && !words.some((w) => scriptOf(lang).test(w))) out.push(`${lang} ${key} is not in its own letters: «${text}»`);
    if (!(SCRIPT[lang]?.source.includes("Cyrillic")) && /\p{Script=Cyrillic}/u.test(text)) out.push(`${lang} ${key} has Russian letters: «${text}»`);
  }
  for (const key of Object.keys(same)) if (dict[key] === undefined) out.push(`${lang} app-same names ${key}, which is not there`);
  return out;
}

test("app words: the two languages of i18n.ts are read whole, with the same words", () => {
  assert.equal(LANGS.length, 17, LANGS.join());
  assert.deepEqual(Object.keys(APP).sort(), ["en", "ru"]);
  assert.equal(Object.keys(APP.ru).length + Object.keys(APP.en).length, (read("../i18n.ts").match(/^ {4}"app\./gm) ?? []).length, "a line of i18n.ts is not read by this test");
  const plain = (d: Dict) => Object.keys(d).filter((k) => !isForm(k)).sort();
  assert.deepEqual(plain(APP.ru), plain(APP.en));
  assert.ok(COUNTED.length > 5, COUNTED.join());
  assert.match(read("../i18n.ts"), /\.\.\.byLang\(import\.meta\.glob\("\.\/i18n\/app\/\*\.json", \{ eager: true, import: "default" \}\)\)/, "i18n.ts does not read app/<lang>.json");
  assert.deepEqual(names("./app/").sort(), OTHERS, "app/: a file for each language but ru and en");
});

for (const lang of OTHERS) {
  test(`app words ${lang}: every word, translated, the same {values}, all the forms of a number`, () => {
    const found = faults(lang, json(`./app/${lang}.json`), json(`./app-same/${lang}.json`), APP.ru, APP.en);
    assert.equal(found.length, 0, `${found.length} faults:\n${found.slice(0, 40).join("\n")}`);
  });
}

test("app words: the check goes red on each kind of fault", () => {
  const base = COUNTED[0], ru = { "app.a": "Открыть {n}", "app.b": "Назад", [base]: "мест: {n}" }, en = { "app.a": "Open {n}", "app.b": "Back", [base]: "{n} seats" };
  const forms = Object.fromEntries(formsOf("de").map((f) => [`${base}.${f}`, "{n} Stühle"]));
  const good: Dict = { "app.a": "{n} öffnen", "app.b": "Zurück", [base]: "{n} Stühle", ...forms };
  const say = (dict: Dict, same: Dict = {}) => faults("de", dict, same, ru, en).join("\n");
  assert.equal(say(good), "");
  const { "app.b": _, ...noB } = good;
  assert.match(say(noB), /de has no app\.b/);
  assert.match(say(Object.fromEntries(Object.entries(good).filter(([k]) => !k.endsWith(".one")))), /de has no .*\.one/);
  assert.match(say({ ...good, "app.b": " " }), /app\.b is empty/);
  assert.match(say({ ...good, "app.a": "öffnen" }), /app\.a fills \{\}, ru \{n\}/);
  assert.match(say({ ...good, "app.b": "Back" }), /app\.b is not translated/);
  assert.match(say({ ...good, "app.b": "Назад" }), /app\.b is not translated[^]*Russian letters/);
  assert.match(say({ ...good, "app.b": "Zurück в" }), /Russian letters/);
  assert.match(say({ ...good, "app.c": "x" }), /app\.c: the app has no such word/);
  assert.equal(say({ ...good, "app.b": "Back" }, { "app.b": "the same word" }), "");
  assert.match(say(good, { "app.b": "the same word" }), /is in app-same, but it differs/);
  const long = { "app.a": "Очень длинная строка тут {n}" }, longEn = { "app.a": "A very long line {n}" };
  assert.match(faults("de", { "app.a": longEn["app.a"] }, { "app.a": "same" }, long, longEn).join(), /a whole line cannot be the same word/);
  assert.match(faults("ka", { "app.a": "Gakhsna {n}" }, {}, { "app.a": "Открыть {n}" }, { "app.a": "Open {n}" }).join(), /not in its own letters/);
});

test("the words shared with the web and the terminal: every Russian one is in every language, and not left Russian", () => {
  const found: string[] = [];
  for (const dir of ["web/src/locales", "depth/ink/locales"]) {
    const of = (lang: string): Dict => JSON.parse(read(`../../../${dir}/${lang}.json`)), ru = of("ru");
    for (const lang of LANGS) {
      const dict = of(lang);
      for (const key of Object.keys(ru)) {
        if (!dict[key]?.trim() && ru[key].trim()) found.push(`${dir}/${lang}.json has no ${key}`);
        if (lang !== "ru" && !/^web\.(set|lang)\./.test(key) && scriptOf(lang).source !== SCRIPT.uk.source && /[а-яё]/i.test(dict[key] ?? "")) found.push(`${dir}/${lang}.json: ${key} is left Russian: «${dict[key]}»`);
      }
    }
  }
  assert.equal(found.length, 0, `${found.length} faults:\n${found.slice(0, 40).join("\n")}`);
});

/** Words written straight into a screen: between two tags, or in what a tag says of itself. The stands (never in the build for people) are out. */
function sewnIn(src: string): string[] {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
  const found = [...code.matchAll(/>([^<>{}]*)<\//g), ...code.matchAll(/\b(?:title|label|placeholder|aria-label|alt|note|sub|text)="([^"]*)"/g),
    // beside a value: <b>Seats: {n}</b>, <b>{n} seats</b>; and in braces: <b>{"Seats"}</b>, title={full ? "Taken" : …}
    ...code.matchAll(/(?<!=)>([^<>{}=;()&]*)\{/g), ...code.matchAll(/\}([^<>{}=;()]*)<\//g), ...code.matchAll(/(?<!=)\{\s*"([^"]*)"\s*\}/g),
    ...code.matchAll(/\b(?:title|label|placeholder|aria-label|alt|note|sub|text|hint)=\{[^{}]*?["`](\p{Lu}\p{L}+[^"`]*)["`]/gu)].map((m) => m[1].trim());
  return found.filter((text) => /\p{L}{2}/u.test(text) && !["PNG", "QR"].includes(text));
}

test("no words are sewn into a screen: each comes from a dictionary", () => {
  assert.deepEqual(sewnIn('<Say size="m">Swim at 7?</Say><Row title="Your place" note={say("a.b")} />{say("a.b")}<b>PNG</b>'), ["Swim at 7?", "Your place"], "the check itself");
  assert.deepEqual(sewnIn('<b>Seats: {n}</b><i>{n} seats</i><u>{"Seats"}</u><Row title={full ? "Taken" : say("a.b")} />').sort(), ["Seats", "Seats:", "Taken", "seats"], "beside a value and in braces");
  const screens = (readdirSync(new URL("../", import.meta.url), { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx") && !/stand|\.gen\.|\.test\./.test(f));
  assert.ok(screens.length > 60, `${screens.length} screens read`);
  assert.deepEqual(screens.flatMap((f) => sewnIn(read(`../${f}`)).map((text) => `${f}: ${text}`)), []);
});
