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

// newdesign4 screen 155 (archive cab-new-offer at 390/820/1440): the live preview over the form; the kind/for/when chips are
// the archive's chip (kind is the node's discount_value, for and when its conditions); «Send for check» publishes
test("screen 155: a new offer is the archive's form at three widths", () => {
  const src = readFileSync(new URL("./Offers.tsx", import.meta.url), "utf8");
  const form = src.slice(src.indexOf("export function NewOffer"));
  for (const g of ["cab-new-offer", "cab-new-offer-tablet", "cab-new-offer-laptop", "cab-chip"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `NewOffer does not take ${g}.gen from the archive`);
  }
  assert.ok(form.includes("discount_value: discount,"), "the kind chip is not the discount the node gets");
  assert.ok(form.includes("...(conditions ? { conditions } : {}),"), "for and when are not the node's conditions");
  assert.ok(!form.includes('setStage("preview")'), "the old preview step is still between the form and publishing");
  for (const g of ["cab-new-offer", "cab-new-offer-tablet", "cab-new-offer-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["offer-text", "offer-publish", "offer-preview-card", "offer-left", "cab-back"]) {
      assert.ok(gen.includes(`data-testid="${id}"`), `${g}: no ${id}`);
    }
    assert.equal(gen.match(/role="radiogroup"/g)?.length, 3, `${g}: not three chip rows (kind, for, when)`);
    assert.match(gen, /\{p\.extra\}\{p\.error\}/, `${g}: no place for the fields the archive does not draw`);
  }
});

// newdesign4 screen 156 (archive cab-offers at 390/820/1440): the offers are the archive's tiles (live coral, expired as the
// stopped tile; the node has no «in check»), «New offer» the last tile, the chosen one's card in the pane under them
test("screen 156: offers are the archive's tiles at three widths", () => {
  const src = readFileSync(new URL("./Offers.tsx", import.meta.url), "utf8");
  for (const g of ["cab-offer-tile", "cab-offers", "cab-offers-tablet", "cab-offers-laptop"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Offers does not take ${g}.gen from the archive`);
  }
  assert.ok(src.includes("live={face.live} check={false} stopped={!face.live}"), "an offer's tile is not its node state (active: live, expired: stopped)");
  assert.ok(src.includes('testid="offer-new" status="" pressed={false} onOpen={onNew}'), "«New offer» is not the last tile");
  assert.ok(!src.includes("useMinWidth"), "the old desktop branch is still there");
  for (const g of ["cab-offers", "cab-offers-tablet", "cab-offers-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    assert.ok(gen.includes('data-testid="cab-grid"'), `${g}: no tile grid`);
    assert.ok(gen.includes("onClick={p.onVenues}"), `${g}: no way back to the venues`);
    assert.ok(!/aria-current="page"[^>]*cab-rail-venues|cab-rail-venues[^>]*aria-current/.test(gen), `${g}: the rail says the venues are the current page`);
  }
});
// newdesign4 screen 151 (archive cab-venues at 390/820/1440): the venues are the archive's generated tiles, «Add a
// venue» is the last tile, the chosen card keeps its place after a code, and every width's drawing leads to the offers
test("screen 151: venues are the archive's tiles at three widths", () => {
  const src = readFileSync(new URL("./Venues.tsx", import.meta.url), "utf8");
  for (const g of ["cab-venue-tile", "cab-venues", "cab-venues-tablet", "cab-venues-laptop"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Venues does not take ${g}.gen from the archive`);
  }
  assert.match(src, /rows\?\.map\(\(v, i\) => \(\s*<VenueTile key=\{v\.id\}/, "no tile per venue");
  assert.match(src, /testid="venue-add-open"[^>]*onOpen=\{onAdd\}/, "«Add a venue» tile does not open the form");
  assert.ok(src.includes('const open = rows?.find((v) => v.id === pick && venueStep(v) !== "done") ?? null;'), "a tile waiting for its code does not open screen 154");
  assert.ok(src.includes("if (open) return <Verify key={open.id} venue={open} onChanged={() => void load()}"), "screen 154 is not what a waiting tile opens");
  for (const g of ["cab-venues", "cab-venues-tablet", "cab-venues-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    assert.match(gen, /cab-grid/, `${g}: no card grid`);
    assert.match(gen, /onClick=\{p\.onOffers\}/, `${g}: nothing leads to the offers`);
  }
});

// newdesign4 screen 152 (archive cab-add-venue at 390/820/1440): the form is the archive's drawing at each width, the
// fields are real inputs, the chip row holds the node's radii, the licence tile stays hidden (no field on the node)
test("screen 152: a new venue is the archive's form at three widths", () => {
  const src = readFileSync(new URL("./Venues.tsx", import.meta.url), "utf8");
  const form = src.slice(src.indexOf("export function AddVenue"));
  for (const g of ["cab-add-venue", "cab-add-venue-tablet", "cab-add-venue-laptop", "cab-chip"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `AddVenue does not take ${g}.gen from the archive`);
  }
  assert.match(form, /RADII\.map\(\(r\) => \(\s*<CabChipScreen key=\{r\} on=\{r === radius\}/, "the chip row does not hold the node's radii");
  assert.ok(form.includes("licence={false}"), "the licence tile is shown though the node has no field for it");
  assert.ok(!form.includes("<Frame"), "AddVenue still draws the old frame");
  for (const g of ["cab-add-venue", "cab-add-venue-tablet", "cab-add-venue-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["venue-name-input", "venue-address", "venue-point", "venue-add", "cab-back"]) {
      assert.ok(gen.includes(`data-testid="${id}"`), `${g}: no ${id}`);
    }
    assert.match(gen, /<input type="text"[^>]*data-testid="venue-name-input"/, `${g}: the name is not an input`);
    assert.match(gen, /\{p\.licence && \(/, `${g}: the licence tile is not behind its flag`);
  }
});

// newdesign4 screen 154 (archive cab-verify at 390/820/1440): the code from the envelope in the archive's three groups,
// one input over them, «No letter came» orders the envelope, «Confirm» sends the code (or orders the first envelope)
test("screen 154: the letter's check is the archive's screen at three widths", () => {
  const src = readFileSync(new URL("./Venues.tsx", import.meta.url), "utf8");
  const v = src.slice(src.indexOf("function Verify("), src.indexOf("export function Venues"));
  for (const g of ["cab-verify", "cab-verify-tablet", "cab-verify-laptop", "cab-code-group"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Verify does not take ${g}.gen from the archive`);
  }
  assert.ok(v.includes("const per = CODE_LENGTH / 3;"), "the code is not split into the archive's three groups");
  assert.ok(v.includes('if (step === "order") return void order();'), "Confirm does not order the first envelope");
  assert.ok(v.includes("onAgain={() => void order()}"), "«No letter came» does not order the envelope again");
  assert.ok(v.includes("licence={false}"), "the licence step is shown though the node has no field for it");
  assert.ok(!src.includes("<Cells"), "the old code cells are still drawn");
  for (const g of ["cab-verify", "cab-verify-tablet", "cab-verify-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["venue-code", "venue-verify", "venue-envelope", "verify-venue", "cab-back"]) {
      assert.ok(gen.includes(`data-testid="${id}"`), `${g}: no ${id}`);
    }
    assert.match(gen, /<input type="text"[^>]*data-testid="venue-code"/, `${g}: the code is not an input`);
  }
});

// newdesign4 screen 157 (archive cab-offer-stats at 390/820/1440): a chosen offer opens its numbers — the node's visits and
// complaints and the venue's circle; the days, «Stop» and «Edit» have nothing on the node and are not drawn as dead buttons
test("screen 157: an offer's numbers are the archive's screen with the node's counts", () => {
  const src = readFileSync(new URL("./Offers.tsx", import.meta.url), "utf8");
  for (const g of ["cab-offer-stats", "cab-offer-stats-tablet", "cab-offer-stats-laptop"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Offers does not take ${g}.gen from the archive`);
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    assert.ok(!/>Stop<|>Edit</.test(gen), `${g}: «Stop» or «Edit» is drawn though the node has no such action`);
    assert.match(gen, /\{p\.days && \(/, `${g}: the 7 days' bars are not behind their flag`);
  }
  assert.ok(src.includes("aNum={String(face.visits)}"), "the first number is not the link's visits");
  assert.ok(src.includes("bNum={String(face.complaints)}"), "the second number is not the complaints");
  assert.ok(src.includes("days={false}"), "the days' bars are shown though the node keeps no days");
});

// newdesign4 screen 159 (archive cab-account at 390/820/1440): the session's e-mail, the venues, the language and
// «Sign out» on the node's calls; «Terms for venues» and «Delete the account» have nothing on the node and are not drawn
test("screen 159: the account is the archive's screen on the node's calls", () => {
  const src = readFileSync(new URL("./Account.tsx", import.meta.url), "utf8");
  for (const g of ["cab-account", "cab-account-tablet", "cab-account-laptop"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Account does not take ${g}.gen from the archive`);
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    assert.ok(!/Terms for venues|Delete the account/.test(gen), `${g}: a tile the node cannot serve is drawn`);
  }
  assert.ok(/await signOut\(\)/.test(src), "«Sign out» does not call the node's sign-out");
  assert.ok(/me\(\)\.then/.test(src), "the e-mail is not read from the node's /adv/me");
  const cab = readFileSync(new URL("./Cabinet.tsx", import.meta.url), "utf8");
  assert.ok(cab.includes('case "account": return <Account'), "the cabinet has no account view");
  for (const f of ["Venues.tsx", "Offers.tsx"]) assert.ok(!readFileSync(new URL(`./${f}`, import.meta.url), "utf8").includes("onAccount={() => {}}"), `${f}: the rail's «Account» leads nowhere`);
});

// newdesign4 screen 158 (archive cab-offer-stopped at 390/820/1440): an offer the node hid after complaints opens the
// stopped screen with «Change»; «Delete» and «Rules for offers» have nothing on the node and are not drawn
test("screen 158: a hidden offer is the archive's stopped screen", () => {
  const src = readFileSync(new URL("./Offers.tsx", import.meta.url), "utf8");
  for (const g of ["cab-offer-stopped", "cab-offer-stopped-tablet", "cab-offer-stopped-laptop"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Offers does not take ${g}.gen from the archive`);
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    assert.ok(!/>Delete<|Rules for offers|alcohol/.test(gen), `${g}: a dead tile or the archive's own text is drawn`);
  }
  assert.ok(src.includes('if (shown.status === "hidden")'), "a hidden offer does not open the stopped screen");
  assert.ok(/o\.status === "hidden" \? say\("app\.cabinet\.stopped_why"\)/.test(src), "a hidden offer's tile in the list reads as expired");
});

// newdesign4 screen 153 (archive cab-place-qr at 390/820/1440): a proved venue opens its place code — the app's place
// QR at the venue's point and circle, its cell in the fragment; the archive's sample code and «Poster PDF» are not drawn
test("screen 153: a proved venue's place code is the archive's screen with the app's place QR", () => {
  const src = readFileSync(new URL("./Venues.tsx", import.meta.url), "utf8");
  for (const g of ["cab-place-qr", "cab-place-qr-tablet", "cab-place-qr-laptop"]) {
    assert.ok(src.includes(`from "../../nd4/screens/${g}.gen"`), `Venues does not take ${g}.gen from the archive`);
    const gen = readFileSync(new URL(`../../nd4/screens/${g}.gen.tsx`, import.meta.url), "utf8");
    assert.ok(!/Poster PDF|Ermou|we count scans/.test(gen), `${g}: the archive's own sample or a claim the node does not keep is drawn`);
    assert.ok(gen.includes("{p.qr}"), `${g}: the archive's sample QR stands instead of the venue's`);
  }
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
test("the cabinet's counts: the letters left and the tries left take the form their language writes", () => {
  const app = appWords();
  const ru = makeSayCount("ru", makeSay("ru", [app]));
  const en = makeSayCount("en", makeSay("en", [app]));
  assert.deepEqual([1, 2, 5, 21, 110].map((n) => ru("app.cabinet.left", n)), ["остался 1", "осталось 2", "осталось 5", "остался 21", "осталось 110"]);
  assert.deepEqual([1, 2, 5, 11, 21].map((n) => ru("app.cabinet.tries", n)), ["Осталась 1 попытка.", "Осталось 2 попытки.", "Осталось 5 попыток.", "Осталось 11 попыток.", "Осталась 21 попытка."]);
  assert.equal(en("app.cabinet.left", 110), "110 left");
  assert.deepEqual([0, 1, 4].map((n) => en("app.cabinet.tries", n)), ["0 tries left.", "1 try left.", "4 tries left."]);
  // English falls back to the Russian word for a key it lacks (say's rule), so every plain key of the cabinet and the forms English uses must be written in English
  for (const key of Object.keys(app.ru)) if (!/\.(few|many)$/.test(key)) assert.ok(key in app.en, `${key} has no English line`);
});

// desktop cab-offers.svg (cabinet item «link icon»): the chosen offer's own link shows in the pane under its card, with the link icon
test("cabinet at the desktop: the chosen offer's link stands in the pane", () => {
  const src = readFileSync(new URL("./Offers.tsx", import.meta.url), "utf8");
  assert.match(src, /shown\??\.external_url && <p className="k-panel k-row k-reg" data-testid="offer-url"><NdIcon name="link" \/>/, "no link row in the offer's pane");
});

// docs/newdesign4 screen 148: the cabinet's sign-in is the archive's screen at every width; the note's minutes are the node's
// link life (relay/node/src/lib/adv.ts LINK_TTL_MS), the e-mail is a real input in the archive's pill.
test("screen 148: the cabinet's sign-in is the archive's screen, its minutes are the node's link life", () => {
  const src = readFileSync(new URL("./SignIn.tsx", import.meta.url), "utf8");
  // the minutes against relay/node/src/lib/adv.ts are checked in scripts/design/nd4-extract.test.py (relay/ is not mounted here)
  assert.match(src, /note=\{say\("app\.cabinet\.link_note", \{ n: LINK_MINUTES \}\)\}/, "SignIn.tsx: the note does not say the link's minutes");
  assert.match(src, /drawing === "laptop" \? CabSignInScreenLaptop : drawing === "tablet" \? CabSignInScreenTablet : CabSignInScreen/, "SignIn.tsx: a width is not the archive's 148");
  for (const f of ["cab-sign-in", "cab-sign-in-tablet", "cab-sign-in-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
    assert.match(gen, /onClick=\{p\.onSend\}[^>]*data-testid="adv-send"/, `${f}.gen.tsx: «Send link» does not send`);
    assert.doesNotMatch(gen, /kalinda|Send link|15 minutes/, `${f}.gen.tsx: the archive's sample words are left in`);
  }
});
