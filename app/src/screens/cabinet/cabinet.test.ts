// The advertiser's cabinet's pure part (depth/core/cabinet.ts), the offer link's reading (depth/core/offer_exit.ts), the
// router's offer path, and the cabinet's number forms in the shell's own words. scripts/run-app-unit-tests.sh, node:test,
// on UTC+14 (the clock tests build their days in local time).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  bareCode, clock, CODE_LENGTH, codeReady, dayAhead, DISCOUNT_MAX_DAYS, discountEnd, discountLabel, endProblem, inOrder, isCabinet, momentIn, MANY_COMPLAINTS,
  type Offer, offerFace, placeFrom, textLeft, tokenFromLink, type Venue, venueState, venueStep,
} from "../../../../depth/core/cabinet.ts";
import { codeOfPath, readExit } from "../../../../depth/core/offer_exit.ts";
import { makeSay, makeSayCount } from "../../i18n-core.ts";

const FILES = ["Account.tsx", "Cabinet.tsx", "Offers.tsx", "SignIn.tsx", "Venues.tsx", "parts.tsx"] as const;
const source = (f: (typeof FILES)[number]) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
/** the test ids a piece of source must carry */
const carries = (src: string, ids: string[], where: string) => { for (const id of ids) assert.ok(src.includes(`data-testid="${id}"`) || src.includes(`testid="${id}"`), `${where}: no ${id}`); };

// T-090.11: the cabinet stands on the redesign's parts (app/src/rw, screens/rw-offers.css), nothing of the archive is left
test("the cabinet is on the redesign's frame, its menu leads to every section, a phone has the two pills", () => {
  for (const f of FILES) assert.doesNotMatch(source(f), /nd4|useDrawing|className="k-/, `${f}: the old markup`);
  const parts = source("parts.tsx");
  for (const id of ["cab-rail-${t.at}", "cab-tab-${t.at}"]) assert.ok(parts.includes(`data-testid={\`${id}\`}`), `parts.tsx: no ${id}`);
  carries(parts, ["cab-rail-new"], "parts.tsx"); assert.ok(parts.includes('backTestid="cab-back"'), "parts.tsx: no way back");
  for (const go of ["onVenues", "onOffers", "onNew", "onAccount"]) assert.ok(parts.includes(`ways.${go}`), `parts.tsx: the menu does not lead by ${go}`);
  assert.ok(parts.includes('aria-current={t.at === at ? "page" : undefined}'), "the menu does not say the page one is on");
  assert.match(source("Offers.tsx"), /name="cabinet-offers"[^>]* at="offers"/, "the offers are not the menu's «Offers»");
});

// a new offer: the live preview over the form; kind is the node's discount_value, for and when its conditions; «Send for check» publishes
test("a new offer: the form and its card, the pills are the node's fields", () => {
  const src = source("Offers.tsx");
  const form = src.slice(src.indexOf("export function NewOffer"));
  assert.ok(form.includes("discount_value: discount,"), "the kind chip is not the discount the node gets");
  assert.ok(form.includes("...(conditions ? { conditions } : {}),"), "for and when are not the node's conditions");
  assert.ok(!form.includes('setStage("preview")'), "the old preview step is still between the form and publishing");
  carries(form, ["offer-text", "offer-publish", "offer-preview-card", "offer-left"], "NewOffer");
  assert.ok(form.includes("onBack={ways.onOffers}"), "no way back to the offers");
  assert.match(source("parts.tsx"), /role="radiogroup"/, "the pills are not one of many");
  for (const row of ["kind", "for", "when"]) assert.ok(form.includes(`<Pills name={label("app.cabinet.${row}_label")}`), `no row of pills «${row}»`);
  carries(form, ["offer-until", "offer-more", "offer-promo", "offer-url"], "NewOffer, the fields under the pills");
  assert.ok(form.includes("<Bad error={refused"), "a refusal is not said");
});

// the offers: a tile each by its node state (live filled, expired and hidden pale; the node has no «in check»), «New offer» the last
test("the offers are tiles by the node's state, «New offer» is the last", () => {
  const src = source("Offers.tsx");
  assert.ok(src.includes('status = face.live ? "active" : o.status === "hidden" ? "hidden" : "expired"') && src.includes('data-testid="offer-tile" data-status={status}'), "an offer's tile is not its node state");
  assert.match(src, /onClick=\{ways\.onNew\} data-testid="offer-new"/, "«New offer» does not open the form");
  assert.ok(src.indexOf('data-testid="offer-new"') > src.indexOf('data-testid="offer-tile"'), "«New offer» is not the last tile");
  assert.ok(!src.includes("useMinWidth"), "a branch by width stands outside the cabinet's frame");
  carries(src, ["cab-grid"], "Offers.tsx");
});
// the venues: a tile each, «Add a venue» the last; the way to the offers is the frame's menu (the first test)
test("the venues are tiles, a waiting one opens the letter's check", () => {
  const src = source("Venues.tsx");
  assert.match(src, /rows\?\.map\(\(v, i\) => \{[^]*?<button key=\{v\.id\}[^\n]*data-testid="venue-tile" data-status=\{state\}/, "no tile per venue");
  assert.match(src, /onClick=\{onAdd\} data-testid="venue-add-open"/, "«Add a venue» tile does not open the form");
  assert.ok(src.includes('const open = rows?.find((v) => v.id === pick && venueStep(v) !== "done") ?? null;'), "a tile waiting for its code does not open the letter's check");
  assert.ok(src.includes("if (open) return <Verify key={open.id} venue={open} onChanged={() => void load()}"), "the letter's check is not what a waiting tile opens");
  carries(src, ["cab-grid"], "Venues.tsx");
});

// a new venue: the fields are real inputs, the pills hold the node's radii, the licence is not asked (no field on the node)
test("a new venue: real fields, the node's radii, no licence", () => {
  const src = source("Venues.tsx");
  const form = src.slice(src.indexOf("export function AddVenue"));
  assert.match(form, /value=\{radius\} onPick=\{setRadius\} all=\{RADII\.map\(\(r\) => /, "the pills do not hold the node's radii");
  assert.doesNotMatch(form, /licence/i, "the licence is asked though the node has no field for it");
  for (const id of ["venue-name-input", "venue-address", "venue-point"]) assert.match(form, new RegExp(`<Field [^\\n]*data-testid="${id}"`), `${id} is not a field`);
  carries(form, ["venue-add"], "AddVenue");
  assert.ok(form.includes("onBack={ways.onVenues}"), "no way back to the venues");
});

// the letter's check: the code from the envelope in three groups, one input over them, «Order an envelope» orders it again,
// «Confirm» sends the code (or orders the first envelope)
test("the letter's check: three groups under one field, the envelope can be ordered again", () => {
  const src = source("Venues.tsx");
  const v = src.slice(src.indexOf("function Verify("), src.indexOf("export function Venues"));
  assert.ok(v.includes("const per = CODE_LENGTH / 3"), "the code is not split into three groups");
  assert.ok(v.includes('if (step === "order") return void order();'), "Confirm does not order the first envelope");
  assert.match(v, /onClick=\{\(\) => void order\(\)\} data-testid="venue-envelope"/, "the envelope cannot be ordered again");
  assert.doesNotMatch(v, /licence/i, "the licence step is shown though the node has no field for it");
  carries(v, ["venue-code", "venue-verify", "venue-envelope", "verify-venue"], "Verify");
  assert.ok(v.includes("onBack={onBack}"), "no way back to the venues");
  assert.match(v, /<input type="text"[^]*?data-testid="venue-code"/, "the code is not an input");
});

// a chosen offer opens its numbers — the node's visits and complaints and the venue's circle; the days, «Stop» and «Edit»
// have nothing on the node and are not drawn as dead buttons
test("an offer's numbers are the node's counts", () => {
  const src = source("Offers.tsx");
  const numbers = src.slice(src.indexOf("function Numbers("), src.indexOf("export function Offers("));
  assert.match(numbers, /"stat-a"\}>\{String\(face\.visits\)\}/, "the first number is not the link's visits");
  assert.match(numbers, /"stat-b"\}>\{String\(face\.complaints\)\}/, "the second number is not the complaints");
  assert.doesNotMatch(numbers, /<button|<Button|\bdays\b/, "an action or the days' bars are drawn though the node has none");
  assert.match(src, /name="cabinet-offer-stats"[^]*?<Numbers offer=\{shown\}/, "a chosen offer does not open its numbers");
});

// the account: the session's e-mail, the venues, the language and «Sign out» on the node's calls; «Terms for venues» and
// «Delete the account» have nothing on the node and are not drawn
test("the account is on the node's calls", () => {
  const src = source("Account.tsx");
  assert.deepEqual([...src.matchAll(/data-testid="([^"]+)"/g)].map((m) => m[1]).sort(), ["account-email", "account-lang", "account-out", "account-venues"], "a row the node cannot serve is drawn, or one is lost");
  assert.ok(/await signOut\(\)/.test(src), "«Sign out» does not call the node's sign-out");
  assert.ok(/me\(\)\.then/.test(src), "the e-mail is not read from the node's /adv/me");
  const cab = readFileSync(new URL("./Cabinet.tsx", import.meta.url), "utf8");
  assert.ok(cab.includes('case "account": return <Account'), "the cabinet has no account view");
  for (const f of ["Venues.tsx", "Offers.tsx"]) assert.ok(!readFileSync(new URL(`./${f}`, import.meta.url), "utf8").includes("onAccount={() => {}}"), `${f}: the rail's «Account» leads nowhere`);
});

// an offer the node hid after complaints opens the stopped screen with «Change»; «Delete» and «Rules for offers» have nothing on
// the node and are not drawn
test("a hidden offer opens the stopped screen", () => {
  const src = source("Offers.tsx");
  const stopped = src.slice(src.indexOf('name="cabinet-offer-stopped"'), src.indexOf('name="cabinet-offer-stats"'));
  carries(stopped, ["stopped-why", "offer-change"], "the stopped offer");
  assert.equal(stopped.match(/<Button /g)?.length, 1, "an action the node does not have is drawn");
  assert.ok(src.includes('if (shown.status === "hidden")'), "a hidden offer does not open the stopped screen");
  assert.ok(/o\.status === "hidden" \? say\("app\.cabinet\.stopped_why"\)/.test(src), "a hidden offer's tile in the list reads as expired");
});

// a proved venue opens its place code — the app's place QR at the venue's point and circle, its cell in the fragment; no poster
test("a proved venue's place code is the app's place QR", () => {
  const src = source("Venues.tsx");
  assert.doesNotMatch(src, /Poster PDF|Ermou|we count scans/, "a sample or a claim the node does not keep is drawn");
  assert.match(src, /data-testid="qr-code" data-link=\{link\}[^]*?<path d=\{code\.d\}/, "the code drawn is not the venue's own link");
  carries(src, ["qr-png", "qr-share", "qr-said"], "the place code");
  assert.ok(src.includes("qrLink(location.origin, place, step)"), "the code is not the app's place QR link");
  assert.ok(/venueStep\(v\) === "done" && v\.place/.test(src), "a proved venue with a point does not open its place code");
});

import { pathOf, seatScreen } from "../../router.ts";

test("the envelope's code: capitals, no dash or spaces, twelve at most — what the node takes bare", () => {
  assert.equal(CODE_LENGTH, 12);
  assert.equal(bareCode("abcdef-ghjklm"), "ABCDEFGHJKLM");
  assert.equal(bareCode(" abc def\tghj klm "), "ABCDEFGHJKLM");
  assert.equal(bareCode("ABCDEFGHJKLMNPQ"), "ABCDEFGHJKLM");
  assert.equal(codeReady("ABCDEFGHJKL"), false);
  assert.equal(codeReady("ABCDEF-GHJKLM"), true);
  assert.equal(codeReady(""), false);
});

test("textLeft: graphemes as the node counts them (an emoji is one), never below zero (w4_cabinet-new-offer: 110 left)", () => {
  assert.equal(textLeft("Second round on us"), 110);
  assert.equal(textLeft(""), 128);
  assert.equal(textLeft("👍".repeat(3)), 125);
  assert.equal(textLeft("x".repeat(200)), 0);
});

test("placeFrom: nothing typed is no point; a pasted point takes the circle; anything else is bad", () => {
  assert.equal(placeFrom("  ", 300), null);
  assert.deepEqual(placeFrom("41.6900, 44.8010", 300), { lat: 41.69, lon: 44.801, area_radius: 300 });
  assert.deepEqual(placeFrom("41,69; 44,8", 1000), { lat: 41.69, lon: 44.8, area_radius: 1000 });
  assert.equal(placeFrom("somewhere", 300), "bad");
  assert.equal(placeFrom("91, 10", 300), "bad");
});

test("a discount's end is 23:00 of the chosen day; past, beyond 90 days, or no day are refused before the node", () => {
  const now = new Date(2026, 9, 18, 12, 0).getTime();
  assert.equal(discountEnd("2026-10-24")?.getHours(), 23);
  assert.equal(discountEnd("2026-10-24")?.getDate(), 24);
  assert.equal(discountEnd("24 Oct"), null);
  assert.equal(endProblem("2026-10-24", now), null);
  assert.equal(endProblem("2026-10-18", now), null);                       // tonight at 23:00 is still ahead at noon
  assert.equal(endProblem("2026-10-18", new Date(2026, 9, 18, 23, 30).getTime()), "past");
  assert.equal(endProblem("2026-10-17", now), "past");
  assert.equal(endProblem(dayAhead(DISCOUNT_MAX_DAYS - 1, now), now), null);
  assert.equal(endProblem(dayAhead(DISCOUNT_MAX_DAYS + 1, now), now), "far");
  assert.equal(endProblem("", now), "bad");
  assert.equal(dayAhead(6, now), "2026-10-24");
  assert.equal(clock(new Date(2026, 9, 18, 23, 0).toISOString()), "23:00");
});

test("discountLabel: the author's free text with one minus of ours, as the card writes it", () => {
  assert.equal(discountLabel("20%"), "−20%");
  assert.equal(discountLabel("-20%"), "−20%");
  assert.equal(discountLabel(" – 15% coffee "), "−15% coffee");
  assert.equal(discountLabel("12.5 %"), "−12.5 %", "a fraction is one amount");
  for (const words of ["2 for 1", "2 по цене 1", "a gift", "подарок"]) assert.equal(discountLabel(words), words, "a minus before words that are not an amount");
});

const offer = (over: Partial<Offer>): Offer => ({
  id: "o", venue_id: "v1", offer_text: "text", discount_value: "10%", conditions: null, promo_code: null, external_url: null, redirect_hits: 0,
  discount_until: new Date(2026, 9, 18, 23, 0).toISOString(), status: "active", published_at: "2026-10-18T10:00:00Z", expires_at: "2026-10-18T20:00:00Z",
  link: "", link_disabled: false, ...over,
});

test("offerFace: a live offer is the big card, an expired one the line with its counts; many complaints are told", () => {
  const names = new Map([["v1", "Khinkali Bar"]]);
  const live = offerFace(offer({ discount_value: "20%", offer_text: "On the second dozen" }), names);
  assert.deepEqual([live.live, live.big, live.text, live.venue, live.until], [true, "−20%", "On the second dozen", "Khinkali Bar", "23:00"]);
  const done = offerFace(offer({ status: "expired", redirect_hits: 48, complaints: 0, venue_id: "gone" }), names);
  assert.deepEqual([done.live, done.visits, done.complaints, done.venue, done.many], [false, 48, 0, "", false]);
  assert.equal(offerFace(offer({ complaints: MANY_COMPLAINTS }), names).many, true);
  assert.equal(offerFace(offer({ complaints: MANY_COMPLAINTS - 1 }), names).many, false);
});

test("inOrder: live offers first, each group newest first; the list given is not changed", () => {
  const list = [
    offer({ id: "old-expired", status: "expired", published_at: "2026-10-01T00:00:00Z" }),
    offer({ id: "old-live", published_at: "2026-10-10T00:00:00Z" }),
    offer({ id: "new-expired", status: "expired", published_at: "2026-10-12T00:00:00Z" }),
    offer({ id: "new-live", published_at: "2026-10-17T00:00:00Z" }),
  ];
  assert.deepEqual(inOrder(list).map((o) => o.id), ["new-live", "old-live", "new-expired", "old-expired"]);
  assert.equal(list[0].id, "old-expired");
});

test("a venue's step: the code once the envelope is ordered, the order before it, nothing once it is proved or suspended", () => {
  const v = (verification_status: string, envelope_expires_at: string | null): Pick<Venue, "verification_status" | "envelope_expires_at"> => ({ verification_status, envelope_expires_at });
  assert.equal(venueStep(v("unverified", null)), "order");
  assert.equal(venueStep(v("unverified", "2026-11-01T00:00:00Z")), "code");
  assert.equal(venueStep(v("verified", null)), "done");
  assert.equal(venueStep(v("suspended", "2026-11-01T00:00:00Z")), "done");
  assert.equal(venueState("verified"), "verified");
  assert.equal(venueState("suspended"), "suspended");
  assert.equal(venueState("whatever the node adds"), "unverified");
});

test("the cabinet's page and its sign-in link: the token rides in the fragment, a mangled one is told apart from no link", () => {
  assert.equal(isCabinet("adv.sosed.place", "/"), true);
  assert.equal(isCabinet("localhost", "/adv"), true);
  assert.equal(isCabinet("localhost", "/adv/enter"), true);
  assert.equal(isCabinet("localhost", "/advice"), false);
  assert.equal(isCabinet("sosed.place", "/feed"), false);
  const token = "ab".repeat(32);
  assert.equal(tokenFromLink("/adv/enter", `#${token}`), token);
  assert.equal(tokenFromLink("/enter/", `#${token}`), token);
  assert.equal(tokenFromLink("/adv/enter", "#short"), "");
  assert.equal(tokenFromLink("/adv/enter", ""), "");
  assert.equal(tokenFromLink("/adv", `#${token}`), null);
});

test("momentIn: «18 October, 23:00» in the language asked", () => {
  const at = new Date(2026, 9, 18, 23, 0).toISOString();
  assert.equal(momentIn("en", at), "October 18, 23:00");
  assert.match(momentIn("ru", at), /^18 октября, 23:00$/);
  assert.equal(momentIn("en", null), "?");
  assert.equal(momentIn("en", "not a date"), "?");
});

const fakeFetch = (status: number, body?: unknown) => (async () => ({ status, json: async () => body })) as unknown as typeof fetch;
test("readExit: the domain and whether the link is off; 404 is no such link; a bad code never asks the node", async () => {
  assert.deepEqual(await readExit("abc123", fakeFetch(200, { domain: "puri.ge", disabled: false })), { at: "ok", exit: { domain: "puri.ge", disabled: false } });
  assert.deepEqual(await readExit("abc123", fakeFetch(404)), { at: "missing" });
  assert.deepEqual(await readExit("abc123", fakeFetch(503)), { at: "failed" });
  assert.deepEqual(await readExit("abc123", fakeFetch(200, { domain: 7 })), { at: "failed" });
  assert.deepEqual(await readExit("abc123", (async () => { throw new Error("offline"); }) as unknown as typeof fetch), { at: "failed" });
  let asked = 0;
  const counting = (async () => { asked++; return { status: 200, json: async () => ({}) }; }) as unknown as typeof fetch;
  assert.deepEqual(await readExit("a/b", counting), { at: "missing" });
  assert.equal(asked, 0);
});

test("the offer link's path: /o/<code> is the exit screen, for a seat and for the router's address", () => {
  assert.equal(codeOfPath("/o/abc123"), "abc123");
  assert.equal(codeOfPath("/o/abc123/"), "abc123");
  assert.equal(codeOfPath("/o/abc123/go"), null);
  assert.equal(codeOfPath("/o"), null);
  assert.deepEqual(seatScreen("/o/abc123"), { at: "offer", code: "abc123" });
  assert.equal(pathOf({ at: "offer", code: "abc123" }), "/o/abc123");
  assert.deepEqual(seatScreen("/o/abc123/go"), { at: "feed" });
});

// The cabinet's numbers agree with their nouns: read from the shell's own dictionary (app/src/i18n.ts), as the screens say them.
function appWords(): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  let lang: string | null = null;
  for (const line of readFileSync("/repo/app/src/i18n.ts", "utf8").split("\n")) {
    const l = line.match(/^  ([a-z]{2}): \{/);
    if (l) { lang = l[1]; out[lang] = {}; continue; }
    if (/^  \},?$/.test(line)) { lang = null; continue; }
    const k = line.match(/^\s+"(app\.(?:cabinet|offer)\.[^"]+)": ("(?:[^"\\]|\\.)*"),?$/);
    if (lang && k) out[lang][k[1]] = JSON.parse(k[2]);
  }
  return out;
}
test("the cabinet's counts: the tries left take the form their language writes", () => {
  const app = appWords();
  const ru = makeSayCount("ru", makeSay("ru", [app]));
  const en = makeSayCount("en", makeSay("en", [app]));
  assert.deepEqual([1, 2, 5, 11, 21].map((n) => ru("app.cabinet.tries", n)), ["Осталась 1 попытка.", "Осталось 2 попытки.", "Осталось 5 попыток.", "Осталось 11 попыток.", "Осталась 21 попытка."]);
  assert.deepEqual([0, 1, 4].map((n) => en("app.cabinet.tries", n)), ["0 tries left.", "1 try left.", "4 tries left."]);
  // English falls back to the Russian word for a key it lacks (say's rule), so every plain key of the cabinet and the forms English uses must be written in English
  for (const key of Object.keys(app.ru)) if (!/\.(few|many)$/.test(key)) assert.ok(key in app.en, `${key} has no English line`);
});

// the chosen offer's own link stands under its card, with the link icon
test("the chosen offer's link stands under its card", () => {
  assert.match(source("Offers.tsx"), /offer\.external_url && [^\n]*<Row icon="link" title=\{offer\.external_url\} data-testid=\{aside \? undefined : "offer-url"\}/, "no link row under the offer's card");
});

// the cabinet's sign-in: the note's minutes are the node's link life (relay/node/src/lib/adv.ts LINK_TTL_MS), the e-mail is a real field
test("the cabinet's sign-in: the e-mail field, the link is sent, its minutes are the node's link life", () => {
  const src = source("SignIn.tsx");
  // the minutes against relay/node/src/lib/adv.ts are checked in scripts/design/nd4-extract.test.py (relay/ is not mounted here)
  assert.match(src, /\{say\("app\.cabinet\.link_note", \{ n: LINK_MINUTES \}\)\}/, "SignIn.tsx: the note does not say the link's minutes");
  assert.match(src, /<Field [^\n]*type="email"[^\n]*data-testid="adv-email"/, "SignIn.tsx: the e-mail is not a real field");
  assert.match(src, /onClick=\{\(\) => void go\(\)\} data-testid="adv-send"/, "SignIn.tsx: «Send the link» does not send");
  assert.doesNotMatch(src, /kalinda|Send link|15 minutes/, "SignIn.tsx: sample words are left in");
});

test("the line of what is wrong with the day is brought in sight when it is said", () => {
  assert.match(source("Offers.tsx"), /<p id="offer-day-problem" ref=\{inSight\}/);
  assert.match(source("Offers.tsx"), /const inSight = [^\n]*scrollIntoView/);
});
