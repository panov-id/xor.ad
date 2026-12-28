// "Me"'s pure part (me-logic.ts) and the band it stands on (depth/core/limits.ts ageBand, shared with the web's
// AgeFilter): the filter's track and what it sends, the step away's price, the sheets' dates and countries.
// scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dayOf, namedDay } from "../../../../depth/core/day.ts";
import { countryName, languageWord, type Names } from "../../i18n/names.ts";
import { ageBand } from "../../../../depth/core/limits.ts";
import { along, awayRows, codeMadeText, dayMonth, filterPatch, filterRange, initial, meParent, moveHandle, noTop, rangeText, revisionDay } from "./me-logic.ts";

test("ageBand: ±2 from 13 up to 20, an open top from 21 with the bottom at most 21", () => {
  assert.deepEqual(ageBand(13), { low: 13, high: 15 });
  assert.deepEqual(ageBand(17), { low: 15, high: 19 });
  assert.deepEqual(ageBand(20), { low: 18, high: 22 });
  assert.deepEqual(ageBand(21), { low: 19, high: null });
  assert.deepEqual(ageBand(32), { low: 21, high: null });
});

test("filterRange: an adult's track is 21..41 (w4_age-filter: 25 and 35 sit at a fifth and seven tenths)", () => {
  const r = filterRange(32, 25, 35);
  assert.deepEqual(r, { min: 21, max: 41, from: 25, to: 35, open: true });
  assert.equal(along(r, r.from), 0.2);
  assert.equal(along(r, r.to), 0.7);
  assert.equal(rangeText(r), "25–35");
  assert.deepEqual(filterPatch(r), { filter_age_min: 25, filter_age_max: 35 });
});

test("filterRange: nothing kept is the whole band; an open top reads 21+ and sends null", () => {
  const r = filterRange(32);
  assert.equal(noTop(r), true);
  assert.equal(rangeText(r), "21+");
  assert.deepEqual(filterPatch(r), { filter_age_min: 21, filter_age_max: null });
});

test("filterRange: a teen's band is closed (no 'no limit'), and values outside it are pulled in", () => {
  const r = filterRange(16, 10, 30);
  assert.deepEqual(r, { min: 14, max: 18, from: 14, to: 18, open: false });
  assert.equal(noTop(r), false);
  assert.deepEqual(filterPatch(r), { filter_age_min: 14, filter_age_max: 18 });
});

test("moveHandle: a handle that goes past the other takes it along; the band holds both", () => {
  const r = filterRange(32, 25, 35);
  assert.deepEqual([moveHandle(r, "from", 38).from, moveHandle(r, "from", 38).to], [38, 38]);
  assert.deepEqual([moveHandle(r, "to", 22).from, moveHandle(r, "to", 22).to], [22, 22]);
  assert.equal(moveHandle(r, "to", 99).to, 41);
  assert.equal(moveHandle(r, "from", 5).from, 21);
});

test("awayRows: a talk that outlasts the break waits, one whose end comes first ends", () => {
  const now = 1_000_000;
  const rows = awayRows({ phrases: 2, likes: 5, ends: [now + 30 * 60, now + 2 * 3600, now + 86400] }, 60, now);
  assert.deepEqual(rows, { phrases: 2, likes: 5, wait: 2, end: 1 });
  assert.equal(awayRows({ phrases: 0, likes: 0, ends: [now + 30 * 60] }, 20, now).wait, 1);
});

test("dayMonth: the sheets' «12 Oct» in English, the day first in Russian; a revision date is that day everywhere", () => {
  assert.equal(dayMonth("en", new Date(2026, 9, 12, 12)), "12 Oct");
  assert.match(dayMonth("ru", new Date(2026, 9, 12, 12)), /^12 окт/);
  assert.equal(revisionDay("2026-10-14").getDate(), 14);
  assert.equal(dayMonth("en", revisionDay("2026-10-14")), "14 Oct");
});

test("initial", () => {
  assert.equal(initial(" alex"), "A");
  assert.equal(initial("ნინო"), "ნ", "Georgian has no capitals in running text");
  assert.equal(initial(""), "?");
});

// The redesign's hub (docs/design/canvas/redesign/src/me.html): the pen is a round button with a label (crowd run flow-1026-110213: no
// fixed-width word to cut), every place of the old hub (125, 126) is drawn and opens its screen; at 1440 the list of the pages is at the side.
test("Me is a tab screen of the frame: the labelled pen, the places wired, the restriction line, the list at the side", () => {
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  assert.match(me, /<RwScreen name="me"[^\n]* tab="me" onTab=\{onTab\} aside=\{list\} asideSide="start"/, "Me is not a tab screen with the list at its side");
  assert.doesNotMatch(me, /<TabBar|<Rail/, "Me: a second menu stands beside the frame's");
  assert.match(me, /<Round icon="pen" label=\{say\("app\.me\.edit"\)\}[^\n]*onClick=\{\(\) => setSub\("name"\)\} data-testid="me-name"/, "Me: the pen has no label or opens nothing");
  assert.match(me, /aria-label=\{hubTitle\("profile"\)\}[^\n]*onClick=\{\(\) => setSub\("name"\)\} data-testid="me-hub-profile"/, "Me: the name in the head opens nothing");
  assert.deepEqual([...me.matchAll(/\{square\("(\w+)", "\w+"\)\}/g)].map((m) => m[1]), ["visibility", "look", "security", "away", "legal"], "Me: a tile is not drawn");
  assert.match(me, /onClick=\{\(\) => setSub\(to\)\} data-testid=\{testid\}/, "Me: the tiles open nothing");
  assert.match(me, /onClick=\{\(\) => setSub\(tiles\.restrictions\[3\]\)\} data-testid=\{tiles\.restrictions\[2\]\}/, "Me: the restrictions are not pressable");
  assert.match(me, /restrictions > 0 \? <span data-testid="me-statements">\{say\("statements\.count"/, "Me: a restriction that stands is not said");
  for (const [id, to] of [["me-place", "place"], ["me-lang", "lang"], ["me-notifications", "notifications"], ["me-support", "support"]])
    assert.ok(me.includes(`onClick={() => setSub("${to}")} data-testid="${id}"`), `Me: ${id} does not open ${to}`);
  const side = readFileSync(new URL("./MeList.tsx", import.meta.url), "utf8");
  assert.deepEqual([...side.matchAll(/\{ sub: "([\w-]+)"/g)].map((m) => m[1]), ["name", "place", "hub-visibility", "theme", "lang", "notifications", "hub-security", "away", "legal", "statements", "support"], "MeList: a page is not in the list");
  assert.match(side, /aria-current=\{r\.sub === lit \? "page" : undefined\} onClick=\{\(\) => onGo\(r\.sub\)\}/, "MeList: the page on show is not lit or a row opens nothing");
  const subs = me.match(/const tiles = \{([^]*?)\} as const/)?.[1] ?? "";
  for (const [key, sub] of [["visibility", "hub-visibility"], ["look", "theme"], ["security", "hub-security"], ["away", "away"], ["legal", "legal"], ["restrictions", "statements"]]) {
    assert.match(subs, new RegExp(`${key}: \\[[^\\]]*"${sub}"\\]`), `the ${key} tile does not open ${sub}`);
  }
});

test("meParent: Back from a sub-page lands on the hub that holds its tile", () => {
  const want: Record<string, string | null> = { name: null, age: null, move: "hub-security", theme: null, lang: null, filter: "hub-visibility",
    hidden: "hub-visibility", blocked: "hub-visibility", pin: "hub-security", reissue: "hub-security", reset: "hub-security",
    "place-qr": "place", away: null, legal: null, statements: null, place: null };
  for (const [sub, hub] of Object.entries(want)) assert.equal(meParent(sub), hub, `Back from ${sub} goes to ${meParent(sub)}, not ${hub}`);
});

// change-pin.svg and lang.svg (coordinator 28.10, decided by the goal sosed = prototype): the sixth digit of the repeat
// saves the PIN with no Save button; a language is picked first and ✓ confirms (and reloads).
test("change-pin saves on the sixth digit; lang confirms with ✓", () => {
  const pin = readFileSync(new URL("./ChangePin.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(pin, /data-testid="pin-go"/, "change-pin still has a Save button");
  assert.match(pin, /useEffect\(\(\) => \{ if \(ready\) void send\(\); \}, \[v\.current, v\.again\]\)/, "change-pin: the sixth digit of the repeat does not save");
  const lang = readFileSync(new URL("./LangPicker.tsx", import.meta.url), "utf8");
  // the shared LangList (T-082.6): a row's tap picks, the screen's Done is the only call to keep
  assert.match(lang, /<LangList radio current=\{pick\} onPick=\{setPick\} only=\{shown\} \/>/, "lang: a tap still reloads instead of picking");
  assert.match(lang, /onClick=\{\(\) => \{ if \(keep\(pick\)\) onBack\(\); \}\} data-testid="lang-go"/, "lang: no ✓ that confirms the pick");
  assert.equal(lang.match(/keep\(/g)?.length, 1, "lang: keep (the reload) is called from more than the confirm");
  assert.match(lang, /role="radiogroup"[^\n]*data-testid="lang-list"/, "lang: the rows are radios of no group");
});

// The redesign (T-090.10, docs/design/canvas/redesign/src/me.html): every page of «Me» stands in MeScreen, which gives it the menu and, at
// 1440, the list of the pages; none draws the archive's markup or a menu of its own.
const PAGES: Record<string, string> = {
  "AgeFilter.tsx": "age-filter", "Blocked.tsx": "blocked", "ChangePin.tsx": "change-pin", "EditName.tsx": "edit-name", "Hidden.tsx": "hidden",
  "Hubs.tsx": "me-hub-security", "LangPicker.tsx": "lang", "Legal.tsx": "legal", "Notifications.tsx": "notifications", "PlaceQr.tsx": "place-qr",
  "Reset.tsx": "reset", "Statements.tsx": "statements", "StepAway.tsx": "step-away", "Support.tsx": "support", "Theme.tsx": "theme", "Visibility.tsx": "me-hub-visibility",
};
/** what is wrong with a page's source; empty when it is the redesign's */
const pageFaults = (src: string, name: string): string[] => [
  ...(src.includes(`<MeScreen name="${name}"`) ? [] : [`not in MeScreen as ${name}`]),
  ...(/from "[^"]*\/nd4\//.test(src) ? ["draws the archive's markup"] : []),
  ...(/<(?:Rail|RailTablet|TabBar|Menu)\b/.test(src) ? ["draws a menu of its own"] : []),
  ...(/<Top [^]*?backTestid="[\w-]+-back"/.test(src) ? [] : ["its back has no testid"]),
];
test("every page of «Me» is the redesign's: in MeScreen, no archive markup, no second menu, a back with its testid", () => {
  for (const [file, name] of Object.entries(PAGES)) assert.deepEqual(pageFaults(readFileSync(new URL(`./${file}`, import.meta.url), "utf8"), name), [], file);
  const reissue = readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8");
  assert.match(reissue, /<MeScreen name=\{`reissue-\$\{step\}`\}/); assert.doesNotMatch(reissue, /\/nd4\//);
  assert.deepEqual(pageFaults('import { X } from "../../nd4/screens/x.gen"; <Rail active="me" />', "x"), ["not in MeScreen as x", "draws the archive's markup", "draws a menu of its own", "its back has no testid"], "the check goes red");
});

test("step-away: three spans to pick from, nothing chosen at first, the button shut until one is", () => {
  const away = readFileSync(new URL("./StepAway.tsx", import.meta.url), "utf8");
  assert.match(away, /useState<AwaySpan \| null>\(null\)/, "step-away: a span is chosen before the person picks");
  assert.match(away, /AWAY_ORDER\.map\([^]*?role="radio" aria-checked=\{span === s\} onClick=\{\(\) => setSpan\(s\)\} data-testid=\{`away-\$\{s\}`\}/, "step-away: the spans are not radios that pick");
  assert.match(away, /off=\{!span\} onClick=\{go\} data-testid="away-go"/, "step-away: the button is not wired, or open with nothing chosen");
  assert.match(away, /data-testid="away-price"/, "step-away: what it costs is not said");
});

// screen 138 departure-1: the archive of 29.10 (goal 30.10 «sosed = newdesign4») draws the head and three rows — talks come
// along, keys stay, this device forgets — in place of the tiles of departure-1.svg (28.10); on every width, not only the pane
test("departure-1: the archive's head and rows — talks, keys, this device", () => {
  const dep = readFileSync(new URL("../Departure.tsx", import.meta.url), "utf8");
  assert.match(dep, /data-testid="move-head">\s*<Top title=\{say\("app\.move\.head"\)\} onBack=\{onBack\}[^]*?\{say\("app\.move\.head_line"\)\}/, "departure-1: no head, or no line under it");
  // the redesign's sheet: this device and the new one side by side, then the keys and what stays
  const rows = /data-testid="move-what">([^]*?)<\/div>/.exec(dep)?.[1] ?? "";
  assert.deepEqual([...rows.matchAll(/testid[:=] ?"move-row-(\w+)"/g)].map((m) => m[1]), ["device", "talks", "keys", "stays"], "departure-1: the rows are not this device, talks, keys, what stays");
  const i18n = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const [k, en] of [["head", "Move sosed"], ["row_keys", "safety codes stay"], ["row_device", "forgets you"]]) assert.ok(i18n.includes(`"app.move.${k}": "${en}"`), `${k}: the archive's English is lost`);
});

test("Reset: six digits typed before the counts came are sent when the counts come", () => {
  const src = readFileSync(new URL("./Reset.tsx", import.meta.url), "utf8");
  assert.ok(/useEffect\(\(\) => \{ if \(counts !== null && pin\.length === PIN_LENGTH && !busy\) void send\(pin\); \}, \[counts\]\)/.test(src),
    "Reset.tsx: no effect on [counts] that sends a full PIN — six digits typed early are never sent");
});

// desktop_1440 6-me: every sub-page opens in the right pane next to Me, none replaces Me at 1440.
// The set is read from Me.tsx's SUBS (the Sub type is made of it since 2026-11-07), so a new sub that is not routed through the pane fails here.
test("every Sub of Me.tsx has its page, and it takes the hub's place at every width", () => {
  const src = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  const subs = [...(src.match(/export const SUBS = \[([^\]]+)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(subs.length >= 17, `Sub type read: ${subs.length}`);
  const routed = subs.filter((s) => new RegExp(`case "${s}":`).test(src));
  assert.deepEqual(routed, subs, `subs without a case: ${subs.filter((s) => !routed.includes(s)).join(",")}`);
  // a sub-page takes the hub's place at every width; at 1440 the list of the pages stays between the menu and it
  assert.match(src, /if \(page\) return <MeSide\.Provider value=\{list\}>\{page\}<\/MeSide\.Provider>;/, "a sub-page does not take the hub's place, or loses the list at its side");
  assert.doesNotMatch(src, /k-me-pane/, "Me still draws the old right pane");
  assert.match(src, /case "away": return <StepAway client=\{client\} onGone=\{onAway\}/, "stepping away goes back to Me instead of the away screen");
  const away = readFileSync(new URL("../Away.tsx", import.meta.url), "utf8");
  assert.match(away, /<div className="rw-me-away">\s*<Card [^]*<Card /, "away is not the two cards that stand side by side at 1440");
  // departure-done the frame of away.svg, edit-age its own page at 1440
  // no pane any more: the move opens /me/move at every width, a finished move takes the whole screen
  assert.match(src, /<SecurityPage onGo=\{setSub\} onMove=\{\(\) => setSub\("move"\)\}/, "the move does not open Me's own page of it, with the list at its side");
  assert.match(src, /if \(moved\) return <DepartureDone onGone=\{onMoved\} \/>;/, "the finished move does not take the whole screen");
  assert.match(src, /case "age": return profile \? <EditName /, "the age tile does not open the profile page (127: name and age at every width)");
  // owner 18.11.2026: the old profile hub (tiles name, age, theme, language) is gone; nothing draws or opens it
  assert.doesNotMatch(readFileSync(new URL("./Hubs.tsx", import.meta.url), "utf8"), /HubPage|me-age-tile/, "the old profile hub is back");
  assert.doesNotMatch(src, /"hub-profile"/, "Me still opens the old profile hub");
  assert.doesNotMatch(src, /noAge/, "127 draws the age beside the name at every width");
  const dep = readFileSync(new URL("../Departure.tsx", import.meta.url), "utf8");
  assert.match(dep, /<RwScreen name="departure" [^\n]*tab="me" sub aside=\{side\}/, "the departure has no menu, or no list of Me's pages at its side");
  assert.match(dep, /<RwScreen name="departure" [^\n]*aside=\{null\} data-state="approved">/, "departure-done: not a screen of its own, with no menu");
  assert.doesNotMatch(dep, /\/nd4\/|<Rail\b/, "the departure draws the archive's markup or a rail of its own");
  assert.match(dep, /<Keys tight onKey=\{\(k\) => \{ padded\.current = true; setPin\(\(p\) => padPressed\(p, k\)\); \}\}/, "departure-1 has no pad, or the pad does not type into the PIN");
  assert.match(dep, /<Signs chars=\{signs\}[^\n]*testid="move-code" \/>/, "departure-2: the code is not shown");
  assert.match(dep, /onClick=\{\(\) => void decide\(false\)\} data-testid="move-no"[^]*?onClick=\{\(\) => void decide\(true\)\} data-testid="move-yes"/, "departure-3: «different» and «same» are not wired, or stand the other way round");
  assert.match(dep, /if \(\(pane \|\| padded\.current\) && !out && canOpen\(pin, busy\)\) void open\(\);/, "departure-1 in the pane: the sixth digit does not ask for the code");
  // no pane: a sub-page stands alone (InPane stays false)
  assert.doesNotMatch(src, /InPane\.Provider/, "Me still puts a sub-page in a pane");
});

// newdesign4 127, the redesign's me-name and me-age: the rule lines are the node's
test("127: the name and the age on one page, with the node's rules", () => {
  const src = readFileSync(new URL("./EditName.tsx", import.meta.url), "utf8");
  assert.match(src, /title=\{say\("app\.me\.rule_name"\)\}[^]*title=\{say\("app\.me\.rule_patch"\)\}/, "EditName: the rule lines are not the node's");
  for (const id of ["edit-name", "edit-left", "edit-age", "edit-age-less", "edit-age-more", "edit-see", "edit-save"]) assert.match(src, new RegExp(`data-testid="${id}"`), `EditName lost ${id}`);
  assert.match(src, /<Bad error=\{/, "EditName: a refusal is not said");
  assert.match(readFileSync(new URL("./Me.tsx", import.meta.url), "utf8"), /case "age": return profile \? <EditName [^\n]* at="age" /, "/me/age does not lead with the age");
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const k of ["age_less", "age_more", "rule_name", "rule_patch", "see_title", "see_line"]) assert.equal(i.split(`"app.me.${k}":`).length - 1, 2, `app.me.${k} is not in both languages`);
});
test("away: until when, what it did, the way back; no menu, no talks at its side", () => {
  const src = readFileSync(new URL("../Away.tsx", import.meta.url), "utf8");
  assert.match(src, /<RwScreen name="away" title=\{label\("app\.away\.title"\)\} aside=\{null\}>/, "away: not the redesign's frame, or something stands at its side");
  assert.doesNotMatch(src, /\/nd4\/|SplitFrame/, "away: the archive's frame is back");
  assert.match(src, /data-testid="away-line">\{say\("app\.away\.sub", \{ time: clock\.time \}\)\}/); assert.match(src, /data-testid="away-until">\{clock\.time\}/);
  for (const k of ["phrases", "talks"]) assert.match(src, new RegExp(`title=\\{say\\("app\\.away\\.${k}"\\)\\} value=`), `away: ${k} are not said`);
  assert.match(src, /wait=\{busy\} onClick=\{back\} data-testid="away-return"/, "away: the way back is not wired");
  assert.match(src, /if \(clock\.over\) onBack\(\);/, "away: the screen does not leave at the end");
});

// screens 128, 144, 145: the picks are the app's own lists, wired
test("theme: one stone, one time and one gem drawn for each id of brands/sosed/theme.ts, in its order", async () => {
  const { THEMES, WHENS, ACCENTS } = await import("../../brands/sosed/theme.ts");
  assert.deepEqual([THEMES.length, WHENS.length, ACCENTS.length], [4, 3, 8]);
  const src = readFileSync(new URL("./Theme.tsx", import.meta.url), "utf8");
  assert.match(src, /THEMES\.map\(\(t\) => \([^]*?role="radio" aria-checked=\{t === theme\} onClick=\{\(\) => pick\(saveChoice, setTheme\)\(t\)\} data-testid=\{`theme-\$\{t\}`\}/, "theme: a stone is not a pick");
  assert.match(src, /onPick=\{pick\(saveWhen, setWhen\)\} choices=\{WHENS\.map\([^\n]*testid: `when-\$\{w\}`/, "theme: a time is not a pick");
  assert.match(src, /ACCENTS\.map\(\(a\) => \([^]*?role="radio" aria-checked=\{a === accent\} onClick=\{\(\) => pick\(saveAccent, setAccent\)\(a\)\} data-testid=\{`accent-\$\{a\}`\}/, "theme: a gem is not a pick");
  // the colours: a stone's swatch in tokens/kit.css, a gem's token in the generated themes
  const kit = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8"), themes = readFileSync(new URL("../../../tokens/nd4-themes.gen.css", import.meta.url), "utf8");
  for (const t of THEMES) assert.ok(kit.includes(`.k-swatch[data-swatch="${t}"]`), `kit.css: no swatch of ${t}`);
  for (const a of ACCENTS) assert.ok(themes.includes(`--gem-${a}:`), `nd4-themes.gen.css: no colour of ${a}`);
  assert.match(src, /onClick=\{onLang\} data-testid="theme-lang"/, "theme: the language row is not wired");
  assert.match(readFileSync(new URL("./Me.tsx", import.meta.url), "utf8"), /<Theme onBack=\{home\} onLang=\{\(\) => setSub\("lang"\)\} \/>/, "Me.tsx: the language row of Look opens nothing");
});

test("legal and statements: the buttons and the consent are wired", () => {
  const legal = readFileSync(new URL("./Legal.tsx", import.meta.url), "utf8");
  assert.match(legal, /<Check checked=\{agreed\} onChange=\{setAgreed\} data-testid="legal-agree">/, "legal: the consent does not toggle");
  assert.match(legal, /wait=\{busy\} off=\{!agreed\} onClick=\{\(\) => void accept\(\)\} data-testid="legal-accept"/, "legal: Accept is not wired, or open before the consent or while it is sent");
  assert.match(legal, /href=\{documentAddress\(brand\.host, r\.document\)\} target="_blank" rel="noopener noreferrer"/, "legal: a document does not open its text");
  const st = readFileSync(new URL("./Statements.tsx", import.meta.url), "utf8");
  assert.match(st, /const toggleWays = \(\) => \{ if \(items && items\.length > 0\) setWays/, "statements: Appeal opens the ways with nothing to appeal");
  assert.match(st, /onClick=\{toggleWays\} data-testid="statements-appeal"/, "statements: Appeal is not wired");
  assert.match(st, /onClick=\{openAppeal\} data-testid="statements-next"/, "statements: the line with the chevron does not open the appeal's page (146)");
  assert.match(st, /onClick=\{onBack\} data-testid="statements-ok"/, "statements: OK does not go back");
});

// newdesign4 130 «Who I see»: the track driven by --a/--b, the two lists, their heads open the pages
test("130: «Who I see» opens as one page and keeps the node's word on a lifted block", () => {
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  assert.match(me, /case "hub-visibility": return profile \? <Visibility /, "the visibility tile does not open screen 130");
  const v = readFileSync(new URL("./Visibility.tsx", import.meta.url), "utf8"), range = readFileSync(new URL("./AgeFilter.tsx", import.meta.url), "utf8");
  assert.match(v, /blocks && blocks\.length > 0 && <p [^>]*data-testid="blocked-note">\{say\("app\.blocked\.note"\)\}/, "the line that a lifted block can't be set again is lost");
  for (const id of ["filter-value", "filter-range", "me-hidden-list", "me-blocked-list", "me-vis-foot", "hidden-restore"]) assert.match(v, new RegExp(`data-testid="${id}"`), `Visibility lost ${id}`);
  for (const to of ["filter", "hidden", "blocked"]) assert.match(v, new RegExp(`onClick=\\{\\(\\) => onGo\\("${to}"\\)\\} data-testid="me-${to}"`), `Visibility: the head of ${to} opens nothing`);
  assert.match(v, /<AgeRange r=\{r\} setR=\{setR\} \/>/); assert.match(v, /<BlockLine [^\n]*onLift=/);
  for (const id of ["filter-from", "filter-to"]) assert.match(range, new RegExp(`data-testid="${id}"`), `AgeRange lost ${id}`);
  assert.match(range, /"--a": along\(r, r\.from\), "--b": along\(r, r\.to\)/, "the track does not follow the band");
  assert.match(readFileSync(new URL("./Blocked.tsx", import.meta.url), "utf8"), /data-testid="blocked-lift"/, "a block's row lost its button");
});

// newdesign4 131 «Security»: each row opens its page
test("131: «Security»: its five rows wired", () => {
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  assert.match(me, /case "hub-security": return <SecurityPage /, "the security tile does not open screen 131");
  const h = readFileSync(new URL("./Hubs.tsx", import.meta.url), "utf8");
  for (const to of ["pin", "reissue", "reset"]) assert.match(h, new RegExp(`\\{opt\\(\\d, "\\w+", "me-${to}", [^\\n]*, \\(\\) => onGo\\("${to}"\\)\\)\\}`), `the ${to} row opens the wrong page`);
  assert.match(h, /"me-move", [^\n]*, onMove\)\}/, "the move row opens the wrong page");
  assert.match(h, /"me-safe", [^\n]*data-testid="me-safe-text"[^\n]*\(\) => onGo\("legal"\)\)\}/, "«How it keeps you safe» opens the wrong page");
  assert.match(h, /data-testid="me-reset-note">\{say\("app\.me\.reset_note"\)\}/);
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  assert.equal(i.split('"app.me.reset_note":').length - 1, 2, "app.me.reset_note is not in both languages");
});

// newdesign4 134 «Change PIN»: one PIN at a time through one field and the pad
test("134: «Change PIN», one step at a time", () => {
  const src = readFileSync(new URL("./ChangePin.tsx", import.meta.url), "utf8");
  for (const id of ["pin-step", "pin-step-sub"]) assert.match(src, new RegExp(`data-testid="${id}"`), `ChangePin lost ${id}`);
  assert.match(src, /testid="pad-eye"/, "ChangePin lost the eye"); assert.match(src, /data-testid=\{pinId\}/, "the field does not carry the step's testid");
  assert.match(src, /\["current", "app\.pin\.current", "rw\.me\.pin_current", "pin-current"\]/);
  assert.match(src, /<Keys onKey=\{\(k\) => \{ if \(!busy\) set\(pressed\(value, k\)\); \}\}/, "the pad does not type into the step's PIN");
  assert.match(src, /setV\(\{ current: "", next: v\.next, again: v\.again \}\)/, "a refused current PIN no longer keeps the new one");
  assert.match(src, /useEffect\(\(\) => \{ if \(ready\) void send\(\); \}, \[v\.current, v\.again\]\);/,
    "after a refused current PIN the new one stays, so the retyped current PIN's sixth digit must save: v.current is not a dep of the save");
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  assert.equal(i.split('"app.pin.again_sub":').length - 1, 2, "app.pin.again_sub is not in both languages");
});

test("135–137: «New paper code»: three steps, the node called once at «Check»", () => {
  const src = readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8");
  assert.match(src, /onBack: \(\) => \{ if \(busy\) return;/, "135–137: Back is not held while the node call is out");
  assert.match(src, /onBack=\{head\.onBack\} backTestid="reissue-back"/, "135–137: the back key is not the held one");
  for (const id of ["reissue-title", "reissue-sub", "reissue-current", "reissue-lost", "reissue-next", "reissue-code", "reissue-stops", "reissue-wrote", "reissue-groups", "reissue-hint", "reissue-confirm"])
    assert.match(src, new RegExp(`data-testid="${id}"`), `Reissue lost ${id}`);
  assert.match(src, /data-testid=\{`reissue-group-\$\{i \+ 1\}`\}/, "Reissue lost the fields of the asked groups");
  assert.equal(src.split("await reissue(client,").length - 1, 1, "the node is not called exactly once");
  assert.match(src, /const wrote = \(\) => \{ if \(saveFailed\) return onDone\(\); setPlaces\(pickPlaces\(\)\); setTyped\(\["", ""\]\); setError\(null\); setStep\(3\); \};/, "«I wrote it down» does not lead to the check");
  assert.match(src, /onClick=\{wrote\} data-testid="reissue-wrote"/, "«I wrote it down» is not wired");
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  assert.match(me, /onLost=\{\(\) => setSub\("move"\)\}/, "«Lost it?» does not lead to the move");
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const k of ["lost", "write_title", "stops", "later", "check_sub", "group", "hint", "check"]) assert.equal(i.split(`"app.reissue.${k}":`).length - 1, 2, `app.reissue.${k} is not in both languages`);
});

test("135–137: the steps' English words are the archive's (kypros-phone.html), each key the step reads", () => {
  const arch = readFileSync(new URL("../../../../docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html", import.meta.url), "utf8");
  const i18n = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  const en = i18n.slice(i18n.lastIndexOf('"app.reissue.current_title"'));
  const keys = { current_title: "Your current code", current_lead: "Type the 4 groups from your paper.", write_title: "Write it down",
    new_sub: "On paper. Not in a photo or a note app.", stops: "The old paper code stops working now", later: "Next we’ll ask for 2 random groups to check.",
    hint: "Letters and digits. O and 0, I and 1 count the same.", check: "Check" };
  const bad = Object.entries(keys).filter(([k, w]) => !arch.includes(`>${w}<`) || !en.includes(`"app.reissue.${k}": "${w}"`)).map(([k]) => k);
  assert.deepEqual(bad, [], `8 keys: ${8 - bad.length} of 8 carry the archive's words; off: ${bad}`);
});

test("135–137: every app.reissue.* key, read from i18n.ts, is in both languages", () => {
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  const keys = [...new Set([...i.matchAll(/"(app\.reissue\.[a-z_]+)":/g)].map((m) => m[1]))];
  const odd = keys.filter((k) => i.split(`"${k}":`).length - 1 !== 2);
  assert.ok(keys.length >= 14, `only ${keys.length} app.reissue.* keys found`);
  assert.deepEqual(odd, [], `${keys.length - odd.length} of ${keys.length} app.reissue.* keys are in both languages; odd: ${odd}`);
});

test("135–137: a failed save after the node swapped the codes is its own path, not the generic catch (Reissue.tsx)", () => {
  const r = readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8");
  const confirm = r.slice(r.indexOf("async function confirm()"), r.indexOf("const write ="));
  const save = confirm.indexOf("await rememberWrappedLongKey(client)");
  const call = confirm.indexOf("await reissue(");
  assert.ok(call > 0 && save > call, "confirm() calls reissue, then saves");
  const between = confirm.slice(call, save);
  assert.match(between, /\}\s*catch \(e\) \{[^}]*failedLine/, "the reissue call's try must close before the save");
  assert.match(confirm.slice(save), /^await rememberWrappedLongKey\(client\);\s*\} catch \{\s*\/\/[^\n]*\n\s*setSaveFailed\(true\)/, "the save has its own catch that sets saveFailed");
  assert.match(r, /say\(saveFailed \? "app\.reissue\.save_failed"/, "136 shows app.reissue.save_failed with the new code");
  assert.match(r, /const wrote = \(\) => \{ if \(saveFailed\) return onDone\(\);/, "«I wrote it down» leaves after a failed save");
});

test("137: the asked pair is pickPlaces', not a fixed one, and the labels, the line and the check read it (Reissue.tsx)", () => {
  const r = readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(r, /PLACES|\[2, 4\]/, "a fixed pair is back");
  assert.match(r, /setPlaces\(pickPlaces\(\)\)/, "«I wrote it down» picks a new pair");
  for (const use of ["groupsAgree(groups, typed, places)", "{ a: places[0], b: places[1] }", "{places.map((n, i) => (", "layOutGroups(typed, index, raw, places)"])
    assert.ok(r.includes(use), `${use} is missing`);
});

// departure-3 of the redesign (move.html departure-check): the question and its line, the node's four signs, «Different · Same» in one row
test("departure-3: the question, four sign cells, «Different · Same»", () => {
  const dep = readFileSync(new URL("../Departure.tsx", import.meta.url), "utf8");
  assert.match(dep, /\{say\("app\.move\.asks"\)\}<\/h1><p [^>]*>\{say\("app\.move\.asks_sub"\)\}/, "departure-3: no question, or no line under it");
  assert.match(dep, /<Signs four chars=\{\[\.\.\.out\.check\]\} [^\n]*testid="move-check" \/>/, "departure-3: the signs are not the node's four");
  assert.match(dep, /<Line>\s*<Button kind="danger" [^\n]*decide\(false\)\} data-testid="move-no">[^\n]*\n\s*<Button icon="check" [^\n]*decide\(true\)\} data-testid="move-yes"/, "departure-3: «Different» then «Same» are not one row of two buttons");
  const i18n = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const [k, en] of [["yes", "Same"], ["no", "Different"]]) assert.ok(i18n.includes(`"app.move.${k}": "${en}"`), `${k}: the archive's English is lost`);
});

test("codeMadeText: «сделан 12 ноября» / «made 12 November» for the day the code was issued; no date, no line", () => {
  const noon = new Date(2026, 10, 12, 12).getTime();
  assert.equal(codeMadeText("ru", noon), "сделан 12 ноября");
  assert.equal(codeMadeText("en", noon), "made 12 November");
  assert.equal(codeMadeText("ru", noon, (date) => `[${date}]`), "[12 ноября]");
  for (const bad of [undefined, null, "x" as unknown as number, NaN, Infinity]) assert.equal(codeMadeText("ru", bad as number | undefined), "");
});
test("app.me.code_made is in the Russian and the English dictionary, with the {date} slot", () => {
  const src = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  const lines = src.split("\n").filter((l) => l.includes('"app.me.code_made"'));
  assert.equal(lines.length, 2);
  for (const l of lines) assert.match(l, /\{date\}/);
});

test("a day where the browser has no names of the months, or no such language, is said in numbers", () => {
  const at = new Date(2026, 11, 8, 12), own = Intl.DateTimeFormat.supportedLocalesOf;
  assert.equal(namedDay("M12 8", at), "08.12");
  assert.equal(namedDay("8 дек.", at), "8 дек.");
  assert.equal(namedDay("8 May", at), "8 May");
  try {
    Intl.DateTimeFormat.supportedLocalesOf = () => [];
    assert.equal(dayOf("ka", at, "short"), "08.12");
  } finally { Intl.DateTimeFormat.supportedLocalesOf = own; }
});

test("a country and a language where the browser has no names: the app's own table, for all its languages", () => {
  const table = (l: string): Names => JSON.parse(readFileSync(new URL(`../../i18n/names/${l}.json`, import.meta.url), "utf8"));
  const of = Intl.DisplayNames.prototype.of, all = Intl.DisplayNames.supportedLocalesOf;
  const check = () => {
    assert.equal(countryName("ka", "GE", table("ka")), "საქართველო");
    assert.equal(languageWord("ka", "de", table("ka")), "გერმანული");
    assert.equal(countryName("ka", "QQ", table("ka")), "QQ");
    assert.equal(languageWord("ka", "qq", table("ka")), undefined);
  };
  try {
    Intl.DisplayNames.prototype.of = (code: string) => code;
    check();
    Intl.DisplayNames.prototype.of = () => "Georgia";
    Intl.DisplayNames.supportedLocalesOf = () => [];
    check();
  } finally { Intl.DisplayNames.prototype.of = of; Intl.DisplayNames.supportedLocalesOf = all; }
  assert.equal(countryName("en", "GE"), "Georgia");
  assert.equal(countryName("en", undefined), "");
  for (const l of ["az", "be", "hy", "ka", "kk", "ky", "tg", "uz"]) {
    const { regions, languages } = table(l);
    assert.ok(Object.keys(regions).length > 240, l);
    for (const c of ["az", "be", "de", "el", "en", "es", "fr", "hy", "ka", "kk", "ky", "pl", "ro", "ru", "tg", "uk", "uz"]) assert.ok(languages[c] && languages[c] !== c, `${l} has no name for ${c}`);
  }
});
