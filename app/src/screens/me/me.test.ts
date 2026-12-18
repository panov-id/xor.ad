// "Me"'s pure part (me-logic.ts) and the band it stands on (depth/core/limits.ts ageBand, shared with the web's
// AgeFilter): the filter's track and what it sends, the step away's price, the sheets' dates and countries.
// scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ageBand } from "../../../../depth/core/limits.ts";
import { along, awayRows, codeMadeText, countryName, dayMonth, filterPatch, filterRange, initial, meParent, moveHandle, noTop, rangeText, revisionDay } from "./me-logic.ts";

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

test("countryName and initial", () => {
  assert.equal(countryName("en", "GE"), "Georgia");
  assert.equal(countryName("en", undefined), "");
  assert.equal(initial(" alex"), "A");
  assert.equal(initial(""), "?");
});

// docs/newdesign4 screen 125 `me` (126 with the restriction line): the hub is the archive's markup at the three widths, the pen is the
// archive's round button with a label (crowd run flow-1026-110213: no fixed-width word to cut), and the six tiles are the archive's six,
// each opening its screen. The tiles are read from the generated file, so a tile the archive adds or drops fails here.
test("Me is the archive's hub 125/126 at three widths: the labelled pen, the six tiles wired, the restriction line", () => {
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  for (const name of ["me-hub", "me-hub-laptop", "me-hub-tablet"]) {
    assert.ok(me.includes(`nd4/screens/${name}.gen`), `Me: ${name} is not the screen drawn`);
    const gen = readFileSync(new URL(`../../nd4/screens/${name}.gen.tsx`, import.meta.url), "utf8");
    assert.match(gen, /^\/\/ generated from [^\n]* screen 125 \(family me-hub: 125, 126\)/, `${name}: not generated from screens 125 and 126`);
    assert.match(gen, /aria-label=\{p\.editLabel\} data-testid="me-name"/, `${name}: the pen has no label`);
    const keys = [...gen.matchAll(/onClick=\{p\.onTile\.(\w+)\}/g)].map((m) => m[1]);
    assert.deepEqual(keys, ["visibility", "look", "security", "away", "legal", "restrictions"], `${name}: the tiles are not the archive's six`);
    assert.match(gen, /\{p\.banner && \(<div role="button"[^>]*onClick=\{p\.onBanner\} data-testid="me-statements"/, `${name}: the restriction line of 126 is not there or not pressable`);
    assert.doesNotMatch(gen, /Eleni|Molos|Tavli|you now/, `${name}: the archive's sample data is left in`);
  }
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
  // screen 129 is the generated me-lang (+ the tile me-lang-tile): the tile's tap picks, the screen's Done is the only call to keep
  assert.match(lang, /onPick=\{\(\) => setPick\(lang\)\}/, "lang: a tap still reloads instead of picking");
  assert.match(lang, /onDone=\{\(\) => \{ if \(keep\(pick\)\) onBack\(\); \}\}/, "lang: no ✓ that confirms the pick");
  assert.equal(lang.match(/keep\(/g)?.length, 1, "lang: keep (the reload) is called from more than the confirm");
  for (const name of ["me-lang", "me-lang-laptop", "me-lang-tablet", "me-lang-tile", "me-lang-tile-laptop", "me-lang-tile-tablet"]) {
    assert.ok(lang.includes(`nd4/screens/${name}.gen`), `lang: ${name} is not the screen drawn`);
  }
  assert.match(readFileSync(new URL("../../nd4/screens/me-lang-tile.gen.tsx", import.meta.url), "utf8"), /^\/\/ generated from /, "the lang tile is hand-made, not generated");
});

// screens 129 and 142 are the generated archive markup; at 1440 they stand in Me's pane and draw no second rail
test("lang and step-away: the generated screens, no rail inside the pane", () => {
  const away = readFileSync(new URL("./StepAway.tsx", import.meta.url), "utf8");
  for (const name of ["me-away", "me-away-laptop", "me-away-tablet"]) assert.ok(away.includes(`nd4/screens/${name}.gen`), `step-away: ${name} is not the screen drawn`);
  assert.match(away, /onClick|onGo=\{go\}/, "step-away: the button is not wired");
  for (const f of ["StepAway.tsx", "LangPicker.tsx"]) {
    const src = readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
    assert.match(src, /!pane && wide === "laptop" && <Rail active="me" \/>/, `${f}: a second rail inside the pane`);
  }
});

// screen 138 departure-1: the archive of 29.10 (goal 30.10 «sosed = newdesign4») draws the head and three rows — talks come
// along, keys stay, this device forgets — in place of the tiles of departure-1.svg (28.10); on every width, not only the pane
test("departure-1: the archive's head and rows — talks, keys, this device", () => {
  const dep = readFileSync(new URL("../Departure.tsx", import.meta.url), "utf8");
  assert.match(dep, /\n {12}<MoveHeadScreen title=\{say\("app\.move\.head"\)\} line=\{say\("app\.move\.head_line"\)\} \/>/, "departure-1: no archive head, or only in the pane");
  const rows = /data-testid="move-what">([^]*?)<\/div>/.exec(dep)?.[1] ?? "";
  assert.deepEqual([...rows.matchAll(/testid="move-row-(\w+)"/g)].map((m) => m[1]), ["talks", "keys", "stays", "device"], "departure-1: the rows are not talks, keys, what stays, this device");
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
  // the archive (kypros-laptop.html 125) draws Me at 1440 as one column, no pane: a sub-page takes the hub's place at every width
  assert.match(src, /if \(page\) return page;/, "a sub-page does not take the hub's place");
  assert.doesNotMatch(src, /k-me-pane/, "Me still draws the old right pane");
  assert.match(src, /case "away": return <StepAway client=\{client\} onGone=\{onAway\}/, "stepping away goes back to Me instead of the away screen");
  const away = readFileSync(new URL("../Away.tsx", import.meta.url), "utf8");
  assert.match(away, /if \(desk\) return \(\s*<SplitFrame name="away"/, "at 1440 the away screen is not the two-column frame of away.svg");
  // departure-done the frame of away.svg, edit-age its own page at 1440
  // no pane any more: the move opens the app's own departure page at every width, a finished move takes the whole screen
  assert.match(src, /onMove=\{onMove\}/, "the move does not open the app's departure page");
  assert.match(src, /if \(moved\) return <DepartureDone onGone=\{onMoved\} \/>;/, "the finished move does not take the whole screen");
  assert.match(src, /case "age": return profile \? <EditName /, "the age tile does not open the profile page (127: name and age at every width)");
  // owner 18.11.2026: the old profile hub (tiles name, age, theme, language) is gone; nothing draws or opens it
  assert.doesNotMatch(readFileSync(new URL("./Hubs.tsx", import.meta.url), "utf8"), /HubPage|me-age-tile/, "the old profile hub is back");
  assert.doesNotMatch(src, /"hub-profile"/, "Me still opens the old profile hub");
  assert.doesNotMatch(src, /noAge/, "127 draws the age beside the name at every width");
  const dep = readFileSync(new URL("../Departure.tsx", import.meta.url), "utf8");
  assert.match(dep, /\{!pane && <Rail active="me" \/>\}/, "the departure in the pane draws a second rail");
  for (const name of ["me-moved", "me-moved-laptop", "me-moved-tablet"]) assert.ok(dep.includes(`nd4/screens/${name}.gen`), `departure-done: ${name} is not the screen drawn`);
  assert.match(dep, /<PinPad onKey=/, "departure-1 has no pad");
  assert.doesNotMatch(dep, /\{pane && <PinPad /, "departure-1 draws the pad in the pane only (sheet 138 has it at 390 and 820 too)");
  assert.match(dep, /pane \? <Shown chars=\{out\.groups\} columns=\{3\} testid="move-code" \/>/, "departure-2 in the pane: the code is not three groups in a row");
  assert.match(dep, /pane \? \(\s*<div className="k-row"[^]*?className="k-icon-btn"[^]*?data-testid="move-no"[^]*?data-testid="move-yes"/, "departure-3 in the pane: not a round ✕ then a wide ✓ in one row");
  assert.match(dep, /if \(\(pane \|\| padded\.current\) && !out && canOpen\(pin, busy\)\) void open\(\);/, "departure-1 in the pane: the sixth digit does not ask for the code");
  // no pane: a sub-page stands alone and draws its own rail (InPane stays false)
  assert.doesNotMatch(src, /InPane\.Provider/, "Me still puts a sub-page in a pane");
  assert.match(readFileSync(new URL("./parts.tsx", import.meta.url), "utf8"), /\{!pane && <Rail active="me" \/>\}/, "a sub-page in the pane draws a second rail");
});

// desktop-1440/1920 6-me away.svg (TAB23): away shows the door, its facts as lines
// newdesign4 127 me-profile: the name page is the archive markup at 3 widths, the rule lines are the node's, not the archive's
test("127: the profile page is the archive's at 3 widths, with the node's rules", () => {
  const src = readFileSync(new URL("./EditName.tsx", import.meta.url), "utf8");
  assert.match(src, /const Screen = wide === "laptop" \? MeProfileScreenLaptop : wide === "tablet" \? MeProfileScreenTablet : MeProfileScreen;/, "EditName does not draw screen 127 by width");
  assert.match(src, /nameRule=\{say\("app\.me\.rule_name"\)\} ageRule=\{say\("app\.me\.rule_patch"\)\}/, "EditName: the rule lines are not the node's");
  for (const f of ["me-profile", "me-profile-tablet", "me-profile-laptop"]) {
    const g = readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
    assert.match(g, /^\/\/ generated from .*screen 127/, `${f} is not screen 127`);
    for (const id of ["edit-name", "edit-left", "edit-age", "edit-age-less", "edit-age-more", "edit-save", "error"]) assert.match(g, new RegExp(`data-testid="${id}"`), `${f} lost ${id}`);
    assert.doesNotMatch(g, /Eleni|5 \/ 20|once a day|twice a year|350 m/, `a sample word of the archive stayed in ${f}`);
  }
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const k of ["age_less", "age_more", "rule_name", "rule_patch", "see_title", "see_line"]) assert.equal(i.split(`"app.me.${k}":`).length - 1, 2, `app.me.${k} is not in both languages`);
});
test("away at desk shows the door and its facts as lines", () => {
  const src = readFileSync(new URL("../Away.tsx", import.meta.url), "utf8");
  assert.match(src, /SplitFrame name="away"[^\n]*mark=\{<NdIcon name="door" className="icon" \/>\} small=\{<NdIcon name="door" className="icon" \/>\} foot=\{cta\} facts=\{lines\}/, "away at desk: no door or no lines");
});

// screens 128, 144, 145 (theme, legal, statements) are the generated archive markup too: each file draws its families at the three
// widths, and at 1440 inside Me's pane draws no second rail. The set is read from the files: a screen added to the list below
// without all of its widths, or one that stops being generated, fails here.
test("theme, legal, statements: generated families at three widths, no rail inside the pane", () => {
  const screens: Record<string, string[]> = {
    "Theme.tsx": ["me-theme"], "Legal.tsx": ["me-legal", "me-legal-tile"], "Statements.tsx": ["me-statements", "me-statement", "me-statement-ways"],
  };
  let seen = 0;
  for (const [file, families] of Object.entries(screens)) {
    const src = readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
    const imported = [...src.matchAll(/nd4\/screens\/(me-[a-z-]+)\.gen"/g)].map((m) => m[1]!);
    for (const fam of families) {
      for (const name of [fam, `${fam}-laptop`, `${fam}-tablet`]) {
        assert.ok(imported.includes(name), `${file}: ${name} is not the screen drawn`);
        assert.match(readFileSync(new URL(`../../nd4/screens/${name}.gen.tsx`, import.meta.url), "utf8"), /^\/\/ generated from /, `${name} is hand-made, not generated`);
        seen++;
      }
    }
    assert.equal(imported.length, families.length * 3, `${file}: a screen is drawn that the list above does not know`);
    assert.match(src, /!pane && wide === "laptop" && <Rail active="me" \/>/, `${file}: a second rail inside the pane`);
    assert.match(src, /!pane && wide === "tablet" && <RailTablet active="me" \/>/, `${file}: no tablet rail outside the pane`);
  }
  assert.equal(seen, 18, "families × widths drawn");
});

// the archive draws the stones, the times and the gems in the order of THEMES, WHENS, ACCENTS: one drawn member for each
test("theme: one stone, one time and one gem drawn for each id of brands/sosed/theme.ts, in its order", async () => {
  const { THEMES, WHENS, ACCENTS } = await import("../../brands/sosed/theme.ts");
  const tsx = readFileSync(new URL("../../nd4/screens/me-theme.gen.tsx", import.meta.url), "utf8");
  for (const [slot, list] of [["theme", THEMES], ["when", WHENS], ["accent", ACCENTS]] as const) {
    const on = [...tsx.matchAll(new RegExp(`p\\.${slot}On\\[(\\d+)\\]`, "g"))].map((m) => Number(m[1]));
    assert.deepEqual([...new Set(on)], list.map((_, i) => i), `${slot}: the archive draws ${new Set(on).size} members, the app has ${list.length}`);
  }
  const src = readFileSync(new URL("./Theme.tsx", import.meta.url), "utf8");
  assert.match(src, /THEMES\[i\]!/); assert.match(src, /WHENS\[i\]!/); assert.match(src, /ACCENTS\[i\]!/);
  assert.match(src, /onLang=\{onLang\}/, "theme: the language row is not wired");
  assert.match(readFileSync(new URL("./Me.tsx", import.meta.url), "utf8"), /<Theme onBack=\{home\} onLang=\{\(\) => setSub\("lang"\)\} \/>/, "Me.tsx: the language row of Look opens nothing");
});

test("legal and statements: the buttons and the consent are the archive's own, wired", () => {
  const legal = readFileSync(new URL("./Legal.tsx", import.meta.url), "utf8");
  assert.match(legal, /onAgree=\{\(\) => setAgreed\(\(a\) => !a\)\}/, "legal: the consent does not toggle");
  assert.match(legal, /onAccept=\{\(\) => void accept\(\)\}/, "legal: Accept is not wired");
  assert.match(legal, /acceptOff=\{!\(agreed && !busy\)\}/, "legal: Accept is open before the consent");
  const gen = readFileSync(new URL("../../nd4/screens/me-legal.gen.tsx", import.meta.url), "utf8");
  assert.match(gen, /data-testid="legal-agree"/); assert.match(gen, /data-testid="legal-accept"/);
  const st = readFileSync(new URL("./Statements.tsx", import.meta.url), "utf8");
  assert.match(st, /const toggleWays = \(\) => \{ if \(items && items\.length > 0\) setWays/, "statements: Appeal opens the ways with nothing to appeal");
  assert.match(st, /onAppeal=\{toggleWays\}/, "statements: Appeal is not wired");
  assert.match(st, /onNext=\{openAppeal\}/, "statements: the line with the chevron does not open the appeal's page (146)");
  assert.match(st, /onOk=\{onBack\}/, "statements: OK does not go back");
});

// newdesign4 130 me-visibility: the archive's «Who I see» at 3 widths, its track driven by --a/--b, its rows from the archive
test("130: «Who I see» is the archive's at 3 widths, the rows its own", () => {
  const read = (f: string) => readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
  for (const f of ["me-visibility", "me-visibility-tablet", "me-visibility-laptop"]) {
    const g = read(f);
    assert.match(g, /^\/\/ generated from .*screen 130/, `${f} is not screen 130`);
    assert.match(g, /"--a": p\.a, "--b": p\.b/, `${f}: the track does not follow the band`);
    for (const id of ["filter-value", "filter-range", "me-hidden-list", "me-blocked-list", "me-vis-foot", "error"]) assert.match(g, new RegExp(`data-testid="${id}"`), `${f} lost ${id}`);
    assert.doesNotMatch(g, /Nikos|sofa|padel|18 – 60/, `a sample word of the archive stayed in ${f}`);
  }
  const rows = read("me-vis-rows");
  assert.match(rows, /^\/\/ generated from .*screen 130/);
  assert.match(rows, /export function HiddenRow/); assert.match(rows, /export function BlockedRow/);
});

test("130: «Who I see» opens as one page and keeps the node's word on a lifted block", () => {
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  assert.match(me, /case "hub-visibility": return profile \? <Visibility /, "the visibility tile does not open screen 130");
  const v = readFileSync(new URL("./Visibility.tsx", import.meta.url), "utf8");
  assert.match(v, /const Screen = wide === "laptop" \? MeVisibilityScreenLaptop : wide === "tablet" \? MeVisibilityScreenTablet : MeVisibilityScreen;/, "Visibility does not draw screen 130 by width");
  assert.match(v, /blockedNote=\{blocks && blocks\.length > 0 \? say\("app\.blocked\.note"\)/, "the line that a lifted block can't be set again is lost");
  for (const id of ["filter-from", "filter-to", "hidden-restore", "blocked-lift"]) assert.match(v, new RegExp(`data-testid="${id}"|testid="${id}"`), `Visibility lost ${id}`);
});

// newdesign4 131 me-security: the archive's «Security» at 3 widths; each tile and row opens its page
test("131: «Security» is the archive's at 3 widths, its tiles and rows wired", () => {
  for (const f of ["me-security", "me-security-tablet", "me-security-laptop"]) {
    const g = readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
    assert.match(g, /^\/\/ generated from .*screen 131/, `${f} is not screen 131`);
    for (const id of ["me-safe", "me-safe-text", "me-reset", "me-reset-note"]) assert.match(g, new RegExp(`data-testid="${id}"`), `${f} lost ${id}`);
    for (const k of ["pin", "reissue", "move"]) assert.match(g, new RegExp(`onClick=\\{p\\.onTile\\.${k}\\}`), `${f}: the ${k} tile opens nothing`);
    assert.doesNotMatch(g, /Change PIN|made in May|keeps you safe|Start over|deletes everything/, `a sample word of the archive stayed in ${f}`);
  }
  const me = readFileSync(new URL("./Me.tsx", import.meta.url), "utf8");
  assert.match(me, /case "hub-security": return <SecurityPage /, "the security tile does not open screen 131");
  const h = readFileSync(new URL("./Hubs.tsx", import.meta.url), "utf8");
  assert.match(h, /const Screen = wide === "laptop" \? MeSecurityScreenLaptop : wide === "tablet" \? MeSecurityScreenTablet : MeSecurityScreen;/, "SecurityPage does not draw screen 131 by width");
  assert.match(h, /onTile=\{\{ pin: \(\) => onGo\("pin"\), reissue: \(\) => onGo\("reissue"\), move: onMove \}\}/, "a security tile opens the wrong page");
  assert.match(h, /onSafe=\{\(\) => onGo\("legal"\)\}/); assert.match(h, /onReset=\{\(\) => onGo\("reset"\)\}/);
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const k of ["safe", "reset_note"]) assert.equal(i.split(`"app.me.${k}":`).length - 1, 2, `app.me.${k} is not in both languages`);
});

// newdesign4 134 change-pin: the archive's «Change PIN» at 3 widths, one PIN at a time through the generated field and pad
test("134: «Change PIN» is the archive's at 3 widths, one step at a time", () => {
  for (const f of ["me-change-pin", "me-change-pin-tablet", "me-change-pin-laptop"]) {
    const g = readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
    assert.match(g, /^\/\/ generated from .*screen 134/, `${f} is not screen 134`);
    for (const id of ["pin-step", "pin-step-sub", "pin-label", "pad-0", "pad-9", "pad-back", "pad-eye"]) assert.match(g, new RegExp(`data-testid="${id}"`), `${f} lost ${id}`);
    assert.match(g, /data-testid=\{p\.pinId\}/, `${f}: the field does not carry the step's testid`);
    assert.doesNotMatch(g, /Your current PIN|make a new one|Forgot it\?/, `a sample word of the archive stayed in ${f}`);
  }
  const src = readFileSync(new URL("./ChangePin.tsx", import.meta.url), "utf8");
  assert.match(src, /const Screen = wide === "laptop" \? MeChangePinScreenLaptop : wide === "tablet" \? MeChangePinScreenTablet : MeChangePinScreen;/, "ChangePin does not draw screen 134 by width");
  assert.match(src, /\["current", "app\.pin\.current", "app\.pin\.current_sub", "pin-current"\]/);
  assert.match(src, /press=\{\(k: string\) => \(\) => \{ if \(!busy\) set\(pressed\(value, k\)\); \}\}/, "the pad does not type into the step's PIN");
  assert.match(src, /setV\(\{ current: "", next: v\.next, again: v\.again \}\)/, "a refused current PIN no longer keeps the new one");
  assert.match(src, /useEffect\(\(\) => \{ if \(ready\) void send\(\); \}, \[v\.current, v\.again\]\);/,
    "after a refused current PIN the new one stays, so the retyped current PIN's sixth digit must save: v.current is not a dep of the save");
  const i = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const k of ["current_sub", "next_sub", "again_sub"]) assert.equal(i.split(`"app.pin.${k}":`).length - 1, 2, `app.pin.${k} is not in both languages`);
});

test("135–137: «New paper code» is the archive's at 3 widths, three steps, the node called once at «Check»", () => {
  assert.match(readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8"), /onBack: \(\) => \{ if \(busy\) return;/, "135–137: Back is not held while the node call is out");
  const ids: Record<string, string[]> = {
    "me-reissue-1": ["reissue-title", "reissue-current", "reissue-lost", "reissue-next"],
    "me-reissue-2": ["reissue-code", "reissue-stops", "reissue-wrote"],
    "me-reissue-3": ["reissue-groups", "reissue-group-1", "reissue-group-2", "reissue-hint", "reissue-confirm"],
  };
  for (const [base, list] of Object.entries(ids)) {
    for (const f of [base, `${base}-tablet`, `${base}-laptop`]) {
      const g = readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
      assert.match(g, new RegExp(`^// generated from .*screen ${134 + Number(base.slice(-1))}`), `${f} is not its archive screen`);
      for (const id of list) assert.match(g, new RegExp(`data-testid="${id}"`), `${f} lost ${id}`);
      assert.match(g, /data-testid=\{p\.backId\}/, `${f}: the back key does not carry its testid`);
      assert.doesNotMatch(g, /Lost it\?|I wrote it down|Check your paper|Write it down|stops working/, `a sample word of the archive stayed in ${f}`);
    }
  }
  const src = readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8");
  for (const n of [1, 2, 3]) assert.match(src, new RegExp(`pick\\(\\[MeReissue${n}Screen, MeReissue${n}ScreenTablet, MeReissue${n}ScreenLaptop\\]\\)`), `Reissue does not draw step ${n} by width`);
  assert.equal(src.split("await reissue(client,").length - 1, 1, "the node is not called exactly once");
  assert.match(src, /goText=\{say\("app\.reg\.wrote"\)\} goOff=\{false\} onGo=\{\(\) => \{ if \(saveFailed\) return onDone\(\); setPlaces\(pickPlaces\(\)\); setTyped\(\["", ""\]\); setError\(null\); setStep\(3\); \}\}/, "«I wrote it down» does not lead to the check");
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
  assert.match(r, /later=\{say\(saveFailed \? "app\.reissue\.save_failed"/, "136 shows app.reissue.save_failed with the new code");
  assert.match(r, /onGo=\{\(\) => \{ if \(saveFailed\) return onDone\(\);/, "«I wrote it down» leaves after a failed save");
});

test("137: the asked pair is pickPlaces', not a fixed one, and the labels, the line and the check read it (Reissue.tsx)", () => {
  const r = readFileSync(new URL("./Reissue.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(r, /PLACES|\[2, 4\]/, "a fixed pair is back");
  assert.match(r, /setPlaces\(pickPlaces\(\)\)/, "«I wrote it down» picks a new pair");
  for (const use of ["groupsAgree(groups, typed, places)", "{ a: places[0], b: places[1] }", "groupLabel={places.map(", "layOutGroups(typed, index, raw, places)"])
    assert.ok(r.includes(use), `${use} is missing`);
});

// screen 140 departure-3: the archive's head, the four signs as its tall cells, «Different · Same» side by side on the phone
test("departure-3: the archive's head, four sign cells, «Different · Same»", () => {
  const dep = readFileSync(new URL("../Departure.tsx", import.meta.url), "utf8");
  assert.match(dep, /<MoveHeadScreen title=\{say\("app\.move\.asks"\)\} line=\{say\("app\.move\.asks_sub"\)\} \/>/, "departure-3: no archive head");
  assert.match(dep, /data-testid="move-check">\n\s*\{\[\.\.\.out\.check\]\.map\(\(c, i\) => <MoveDigitScreen key=\{i\} sign=\{c\} \/>\)\}/, "departure-3: the signs are not the archive's cells");
  // the phone's foot (not the pane's ✕ ✓ row): two equal pills, the quiet «Different» first, the accent «Same» second
  assert.match(dep, /<button type="button" className="cta cta-quiet" style=\{\{ flex: 1 \}\}[^\n]*decide\(false\)\} data-testid="move-no">[^\n]*\n\s*<button type="button" className="cta cta-primary" style=\{\{ flex: 1 \}\}[^\n]*decide\(true\)\} data-testid="move-yes"/, "departure-3: on the phone «Different» then «Same» are not one row of two pills");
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
