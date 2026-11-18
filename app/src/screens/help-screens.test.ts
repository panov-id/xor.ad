// newdesign4 16, 34/35, 45, 132, 133, 146: the help and system screens, each opened from where the inventory says it opens.
// Source-reading checks (the screens need a browser) plus the pure parts (notif-logic.ts, appeal-logic.ts, Site.tsx's language list).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APPEAL_MAX, appealCount, appealText } from "./me/appeal-logic.ts";
import { markAsked, NOTIF_DEFAULT, NOTIF_KINDS, notifDue, QUIET_HOURS, readNotif, writeNotif } from "./notif-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const WIDTHS = ["", "-tablet", "-laptop"];
const keyed = (k: string) => assert.equal(read("../i18n.ts").split(`"${k}":`).length - 1, 2, `i18n.ts: ${k} is not in both languages`);
const noSample = (name: string, words: RegExp) => { for (const w of WIDTHS) assert.doesNotMatch(read(`../nd4/screens/${name}${w}.gen.tsx`), words, `${name}${w}: the archive's sample is written in`); };

test("34/35 help-feed: the feed's «?» opens the tour (the archive's ring and card), see feed-tour.test.ts", () => {
  const f = read("./Feed.tsx");
  assert.ok(f.includes('help={() => setTour(true)}'), "Feed.tsx: the «?» opens nothing");
  assert.match(read("../shell/Tour.tsx"), /nd4\/screens\/tour\.gen/, "Tour.tsx does not draw the archive's card");
});

test("45 link-gone: /l/<id> the node calls gone is the archive's screen, at three widths, no sample words", () => {
  const scan = read("./LostScan.tsx");
  assert.match(scan, /if \(page\?\.state === "gone"\) return <LinkGone onOpen=\{onOpen\} \/>;/, "LostScan.tsx: a gone notice does not open link-gone");
  for (const w of WIDTHS) assert.match(read(`../nd4/screens/link-gone${w}.gen.tsx`), /^\/\/ generated from .*screen 45/, `link-gone${w} is not screen 45`);
  noSample("link-gone", /This phrase has faded|See phrases nearby/);
  for (const k of ["title", "line", "go"]) keyed(`app.link_gone.${k}`);
  const gone = read("./LinkGone.tsx");
  assert.match(gone, /onBack=\{onOpen\}/); assert.match(gone, /onGo=\{onOpen\}/);
});

test("132 notif-ask: after the first agreed talk, once, only while the browser has not decided", () => {
  assert.equal(notifDue("default", null), false, "no store: nothing to remember the ask in");
  const kept = new Map<string, string>();
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  assert.equal(notifDue("default", store), true);
  assert.equal(notifDue("granted", store), false);
  assert.equal(notifDue("denied", store), false);
  assert.equal(notifDue(null, store), false, "a browser with no notifications is never asked");
  markAsked(store);
  assert.equal(notifDue("default", store), false, "asked once");
  const app = read("../shell/App.tsx");
  assert.equal(app.split("afterAgreed();").length - 1, 2, "App.tsx: both the screen's and the pane's agreed talk ask");
  assert.match(app, /\{notifAsk && seated && <NotifAsk onClose=\{\(\) => setNotifAsk\(false\)\} \/>\}/, "App.tsx: the ask is not drawn");
  for (const w of WIDTHS) assert.match(read(`../nd4/screens/notif-ask${w}.gen.tsx`), /^\/\/ generated from .*screen 132/);
  noSample("notif-ask", /Want a nudge|Someone liked you back/);
  const ask = read("./NotifAsk.tsx");
  assert.match(ask, /Notification\.requestPermission\(\)/, "«Allow» does not ask the browser");
  assert.match(ask, /onNotNow=\{onClose\}/);
});

test("133 notif-settings: four switches and quiet hours kept on the device, opened at /me/notifications", () => {
  const kept = new Map<string, string>();
  const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  assert.deepEqual(readNotif(store), NOTIF_DEFAULT);
  assert.deepEqual(NOTIF_DEFAULT.on, { liked: true, messages: true, move: true, offers: false }, "the archive's first look: three on, «Offers» off");
  writeNotif(store, { on: { ...NOTIF_DEFAULT.on, offers: true }, quiet: 2 });
  assert.deepEqual(readNotif(store), { on: { liked: true, messages: true, move: true, offers: true }, quiet: 2 });
  kept.set("sosed.notif", "{broken");
  assert.deepEqual(readNotif(store), NOTIF_DEFAULT, "a broken record is the default");
  kept.set("sosed.notif", JSON.stringify({ on: { liked: "yes" }, quiet: 9 }));
  assert.deepEqual(readNotif(store), NOTIF_DEFAULT, "a wrong shape is the default");
  assert.equal(NOTIF_KINDS.length, 4); assert.equal(QUIET_HOURS.length, 3);
  const me = read("./me/Me.tsx");
  assert.match(me, /"statements", "notifications"/, "Me.tsx: /me/notifications is not a place of Me");
  assert.match(me, /case "notifications": return <Notifications onBack=\{home\} \/>;/);
  for (const w of WIDTHS) {
    const g = read(`../nd4/screens/notif-settings${w}.gen.tsx`);
    assert.match(g, /^\/\/ generated from .*screen 133/);
    for (let i = 0; i < 4; i++) assert.ok(g.includes(`data-testid="notif-row-${i}"`), `notif-settings${w}: no row ${i}`);
    for (let i = 0; i < 3; i++) assert.ok(g.includes(`data-testid="notif-quiet-${i}"`), `notif-settings${w}: no quiet chip ${i}`);
  }
  noSample("notif-settings", /Liked you back|at most once a minute|22:00–8:00/);
});

test("146 appeal: «what next» on a restriction opens it; the field is 500 characters; nothing is sent", () => {
  assert.equal(appealText("x".repeat(600)).length, APPEAL_MAX);
  assert.equal(appealCount(""), "0 / 500");
  assert.equal(appealCount("абв"), "3 / 500");
  const st = read("./me/Statements.tsx");
  assert.match(st, /if \(appealing && items && items\.length > 0\)[\s\S]*<Appeal /, "Statements.tsx: the appeal's page is not opened");
  assert.match(st, /onNext=\{openAppeal\}/);
  const ap = read("./me/Appeal.tsx");
  assert.doesNotMatch(ap, /client\.|fetch\(|request\(/, "Appeal.tsx: it sends something, the node has no appeal call");
  assert.match(ap, /app\.appeal\.unsent/);
  for (const w of WIDTHS) assert.match(read(`../nd4/screens/appeal${w}.gen.tsx`), /^\/\/ generated from .*screen 146/);
  noSample("appeal", /rescue puppies|different moderator|Send appeal|No new phrases till Friday/);
  for (const k of ["title", "why", "send", "note", "unsent"]) keyed(`app.appeal.${k}`);
});

test("16 site: /site opens before any unlock and «Enter the app» starts the app", () => {
  const app = read("../shell/App.tsx");
  const site = app.indexOf('=== "/site"'), grace = app.indexOf("unlockByGrace(record)"), gate = app.indexOf("const to = gateScreen(location.pathname");
  assert.ok(site > grace && site < gate, "App.tsx: /site is not opened before the gate");
  assert.match(app, /case "site": return <Site onEnter=\{\(\) => \{ location\.assign\("\/"\); \}\}/);
  assert.match(read("../router.ts"), /site: "\/site"/);
  for (const w of WIDTHS) {
    const g = read(`../nd4/screens/site${w}.gen.tsx`);
    assert.match(g, /^\/\/ generated from .*screen 16/);
    for (let i = 0; i < 6; i++) assert.ok(g.includes(`data-testid="site-tile-${i}"`), `site${w}: no tile ${i}`);
    assert.ok(g.includes('data-testid="site-enter"') && g.includes('data-testid="site-foot"'));
  }
  noSample("site", /The people on your street|Enter the app|Lost a pet|For venues/);
  for (const k of ["tagline", "lead", "enter", "enter_note", "venue", "venue_sub", "venue_go", "paper", ...["say", "like", "play", "lost", "spots", "places"].flatMap((t) => [t, `${t}_sub`])]) keyed(`app.site.${k}`);
});
