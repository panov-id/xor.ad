// The entry: Splash.tsx, Register.tsx and Unlock.tsx draw the redesign (T-090, docs/design/canvas/redesign/src/entry.html) on the parts of
// src/rw.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

const OLD = /nd4\/|className="nd-|className="k-/;   // the archive's screens and the kits before the redesign
const has = (src: string, file: string, ids: string[]) => { for (const id of ids) assert.ok(src.includes(`data-testid="${id}"`), `${file}: no ${id}`); };

test("T-090: Register.tsx draws its five screens on the redesign's parts; every step has its dots and its way back", () => {
  const src = read("./Register.tsx");
  assert.doesNotMatch(src, OLD, "Register.tsx: the archive's markup is still drawn");
  assert.match(src, /const screenId = step === 1 \? "register-1" : step === 2 \? \(stage === "again" \? "register-2b" : "register-2"\) : checking \? "register-3-check" : "register-3";/);
  assert.match(src, /<Entry name=\{screenId\} title=\{title\}>/, "the screen does not name itself");
  assert.match(src, /<EntryTop onBack=\{goBack\} backTestid="register-back" now=\{step\} of=\{3\} label=\{say\("web\.register\.step", \{ n: step, m: 3 \}\)\} testid="steps" \/>/, "the head lost the dots or «back»");
  assert.match(src, /const back = step === 1 \? onBack : step === 2 \? \(stage === "again" \? restartPin : \(\) => setStep\(1\)\) : checking \? \(\) => setChecking\(false\) : null;/, "«back» leads elsewhere");
  has(src, "Register.tsx", ["name", "register-left", "age-less", "age", "age-more", "register-age-min", "consent", "legal-links", "register-have", "restore", "arrive",
    "register-busy", "error", "register-retry", "pin-mismatch", "paper-code", "paper-groups", "show-again", "wrote"]);
  for (const [id, word] of [["next", "web.offer.continue"], ["confirm", "app.reg.done"]]) assert.ok(src.includes(`{ testid: "${id}", word: say("${word}")`), `the foot has no ${id}`);
});

test("T-090: a shut «continue» keeps its focus and says why once pressed", () => {
  const src = read("./Register.tsx");
  assert.match(src, /onClickCapture=\{\(e\) => \{ if \(\(e\.target as Element\)\.closest\('\[aria-disabled="true"\]'\)\) setPressed\(\(n\) => n \+ 1\); \}\}/, "a press on it is not heard");
  assert.match(src, /className=\{pressed > 0 \? "rw-bad" : "sr-only"\} data-pressed=\{pressed > 0 \? "yes" : undefined\} role=\{pressed > 0 \? "alert" : undefined\}>\{reason\}/, "the reason is not shown and said");
  assert.match(src, /<Button off=\{!!reason\} wait=\{pending\} aria-describedby=\{reason \? why : undefined\}/, "the button is not shut by the reason");
});

test("T-090: Unlock.tsx stands on the redesign: one PIN field, in the door of the card on a phone, in the form from 820", () => {
  const src = read("./Unlock.tsx");
  assert.doesNotMatch(src, OLD, "Unlock.tsx: the archive's markup is still drawn");
  assert.match(src, /<RwScreen name=\{error \? "unlock-error" : "unlock"\}/, "the refusal is not a screen of its own");
  assert.equal(src.split('data-testid="unlock-pin"').length - 1, 1, "not one PIN field");
  assert.match(src, /\{wide \? <NameCard at="side" \/> : <NameCard at="door" corner=\{more\}[^\n]*>\{dots\}\{under\}<\/NameCard>\}/, "the phone's door has no PIN, or no «⋯»");
  assert.match(src, /\{wide && <Card className="rw-entry-pin">\{dots\}\{under\}<\/Card>\}/, "from 820 the form has no PIN");
  assert.match(src, /setTimeout\(\(\) => input\.current\?\.focus\(\), 0\); return \(\) => clearTimeout\(t\); \}, \[refusals, wide\]\);/, "after a refusal the title keeps the focus and the keyboard types nothing");
});

test("T-090: the name card keeps its share and its links; the splash its language and «continue»", () => {
  const src = read("./Splash.tsx");
  assert.doesNotMatch(src, OLD, "Splash.tsx: the archive's markup is still drawn");
  has(src, "Splash.tsx", ["splash-share", "splash-share-said", "splash-terms", "splash-privacy", "lang-open", "start"]);
  assert.match(src, /<RwScreen key="lang" name="splash"[^>]*data-state="lang">/, "the list of languages is not the splash's state");
  assert.match(src, /\{!bare && \(\s*<button type="button" className="rw-round"/, "loading has a «share»");
});

test("the name card: the icons step away from a finger and hop; share and the legal links are the card's", () => {
  const p = read("./Splash.tsx");
  for (const w of ["onPointerMove", "onPointerLeave", "onPointerDown", "\".rw-entry-float\"", "flee(", "navigator.share"]) assert.ok(p.includes(w), `Splash.tsx: ${w}`);
  for (const w of ["{brand.name}", "say(\"app.splash.share\"", "onClick={() => void share()}", "documentAddress(brand.host, \"terms\")", "documentAddress(brand.host, \"privacy\")", "v {version}"]) assert.ok(p.includes(w), `the card: ${w}`);
});
