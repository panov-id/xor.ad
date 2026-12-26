// newdesign4 16, 34/35, 45, 132, 133, 146: the help and system screens, each opened from where the inventory says it opens.
// Source-reading checks (the screens need a browser) plus the pure parts (notif-logic.ts, appeal-logic.ts, Site.tsx's language list).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APPEAL_MAX, appealCount, appealText } from "./me/appeal-logic.ts";
import { markAsked, NOTIF_DEFAULT, NOTIF_KINDS, notifDue, QUIET_HOURS, readNotif, writeNotif } from "./notif-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const keyed = (k: string) => assert.equal(read("../i18n.ts").split(`"${k}":`).length - 1, 2, `i18n.ts: ${k} is not in both languages`);

test("34/35 help-feed: the feed's «?» opens the tour (the redesign's ring and card), see feed-tour.test.ts", () => {
  const f = read("./Feed.tsx");
  assert.match(f, /onClick=\{\(\) => setTour\(true\)\} data-testid="feed-help"/, "Feed.tsx: the «?» opens nothing");
  assert.match(read("../shell/Tour.tsx"), /className="rw-tour-ring"[\s\S]*className="rw-tour"/, "Tour.tsx does not draw the redesign's ring and card");
});

test("45 link-gone: /l/<id> the node calls gone is its own page, the button and the × start the app", () => {
  const scan = read("./LostScan.tsx");
  assert.match(scan, /if \(page\?\.state === "gone"\) return <LinkGone onOpen=\{onOpen\} \/>;/, "LostScan.tsx: a gone notice does not open link-gone");
  for (const k of ["title", "line", "go"]) keyed(`app.link_gone.${k}`);
  const gone = scan.slice(scan.indexOf("function LinkGone("), scan.indexOf("export function LostScan("));
  assert.match(gone, /<Page name="link-gone" state="gone" [^\n]*onOpen=\{onOpen\} backTestid="link-gone-back"/); assert.match(gone, /onClick=\{onOpen\} data-testid="link-gone-go"/);
  assert.match(scan, /<Top onBack=\{onOpen\}/, "the × does not start the app");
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
  const ask = read("./NotifAsk.tsx");
  assert.match(ask, /<Sheet title=\{say\("app\.notif\.title"\)\} onClose=\{onClose\} closeTestid="notif-close" testid="notif-ask">/, "the ask is not the redesign's sheet, or its × does not close it");
  assert.match(ask, /data-screen="notif-ask"/, "the ask lost its name");
  assert.doesNotMatch(ask, /nd4\/|className="[^"]*\b(?:k|nd)-/, "the archive's screen is still drawn");
  assert.doesNotMatch(ask, /Want a nudge|Someone liked you back/, "the archive's sample is written in");
  for (const [i, k] of ["liked", "messages", "move"].entries()) assert.match(ask, new RegExp(`title=\\{say\\("app\\.notif\\.${k}"\\)\\} data-testid="notif-kind-${i}"`), `the ask does not name «${k}»`);
  assert.match(ask, /Notification\.requestPermission\(\)/, "«Allow» does not ask the browser");
  assert.match(ask, /onClick=\{allow\} data-testid="notif-allow"/, "«Allow» does nothing");
  assert.match(ask, /onClick=\{onClose\} data-testid="notif-not-now"/, "«Not now» does not close the ask");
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
  const n = read("./me/Notifications.tsx");
  assert.match(n, /NOTIF_KINDS\.map\(\(k, i\) => [^]*?on=\{state\.on\[k\]\}[^]*?data-testid=\{`notif-row-\$\{i\}`\}/, "a switch is not drawn for each kind");
  assert.match(n, /\(\[0, 1, 2\] as const\)\.map\([^\n]*testid: `notif-quiet-\$\{i\}`/, "the quiet hours are not three choices");
  assert.match(n, /writeNotif\(store\(\), next\)/, "a switch is not kept"); assert.doesNotMatch(n, /\/nd4\//);
});

test("146 appeal: «what next» on a restriction opens it; the field is 500 characters; the send goes to support", () => {
  assert.equal(appealText("x".repeat(600)).length, APPEAL_MAX);
  assert.equal(appealCount(""), "0 / 500");
  assert.equal(appealCount("абв"), "3 / 500");
  const st = read("./me/Statements.tsx");
  assert.match(st, /if \(appealing && items && items\.length > 0\)[\s\S]*<Appeal /, "Statements.tsx: the appeal's page is not opened");
  assert.match(st, /onClick=\{openAppeal\} data-testid="statements-next"/);
  const ap = read("./me/Appeal.tsx");
  assert.match(ap, /client\.supportSend\(/, "Appeal.tsx: it does not send the appeal to support (T-051.5)");
  assert.doesNotMatch(ap, /app\.appeal\.unsent/);
  assert.match(ap, /<MeScreen name="appeal" title=\{title\} data-sent=\{done \? "yes" : undefined\}>/, "the appeal is not a page of «Me», or does not say it is sent");
  assert.doesNotMatch(ap, /nd4\/|className="[^"]*\b(?:k|nd)-/, "the archive's screen is still drawn");
  assert.match(ap, /<Area [^>]*onChange=\{\(v\) => setText\(appealText\(v\)\)\} maxLength=\{APPEAL_MAX\}[^]*?data-testid="appeal-text"/, "the field is not held to 500 characters");
  assert.match(ap, /<Button icon="send" wait=\{busy\} off=\{done\} onClick=\{send\} data-testid="appeal-send">/, "«Send appeal» does nothing, or can be pressed twice");
  assert.doesNotMatch(ap.replace(/^\/\/.*$/gm, ""), /rescue puppies|different moderator|Send appeal|No new phrases till Friday/, "the archive's sample is written in");
  for (const k of ["title", "why", "send", "note", "sent", "limit", "gone", "failed", "empty"]) keyed(`app.appeal.${k}`);
});

