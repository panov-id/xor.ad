// newdesign4 61 `composer-offer`: «New phrase» from a venue's offer: the picked offer first, its chip on the phrase, its
// discount and venue sent with the phrase; the screen is the archive's (nd4/screens/composer-offer*.gen.tsx).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nearOffers, offerChip, offerFields } from "./composer-logic.ts";

const kalinda = { id: "o1", kind: "offer", text: "−15% for two on coffee", offer: { discount_value: "−15%", conditions: "till 18:00", venue_name: "Kalinda" } };
const lemoni = { id: "o2", kind: "offer", text: "Second lemonade free", offer: { discount_value: "1+1", venue_name: "Lemoni" } };
const phrase = { id: "p1", kind: "phrase", text: "swim?" };

test("61: the picked offer first, then the next venue's; phrases are not offers", () => {
  assert.deepEqual(nearOffers([phrase, kalinda, lemoni], "o2").map((o) => o.id), ["o2", "o1"]);
  assert.deepEqual(nearOffers([phrase, lemoni], "gone").map((o) => o.id), ["o2"]);
});

test("61: the chip and what goes to the node", () => {
  assert.equal(offerChip(kalinda), "−15% · Kalinda");
  assert.deepEqual(offerFields(kalinda), { discount_value: "−15%", conditions: "Kalinda · till 18:00" });
  assert.deepEqual(offerFields(lemoni), { discount_value: "1+1", conditions: "Lemoni" });
});

test("61: the composer draws the archive's screen and sends the offer with the phrase", () => {
  const c = readFileSync(new URL("./Composer.tsx", import.meta.url), "utf8");
  assert.match(c, /ComposerOfferScreenLaptop : wide === "tablet" \? ComposerOfferScreenTablet : ComposerOfferScreen/, "Composer.tsx: 61 is not drawn by width");
  assert.match(c, /if \(state\.offers\?\.length\) \{/, "Composer.tsx: an empty list of offers draws an empty 61");
  assert.match(c, /\.\.\.\(picked \? offerFields\(picked\) : \{\}\)/, "Composer.tsx: the picked offer is not sent with the phrase");
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(card, /OfferHand|offer_say|onSay\(card\.id\)/, "feed-card: «Say it with this offer» is back (owner 29.11, question 22: the button is removed)");
  assert.doesNotMatch(readFileSync(new URL("../i18n.ts", import.meta.url), "utf8"), /app\.card\.offer_say/, "i18n: app.card.offer_say is still in a dictionary");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/composer-offer${w}.gen.tsx`, import.meta.url), "utf8");
    assert.equal(gen.split('data-testid="composer-offer"').length - 1, 4, `composer-offer${w}: not two offers in two looks`);
    assert.doesNotMatch(gen, /Kalinda|Lemoni|offers nearby|Both of you show/, `composer-offer${w}: the archive's sample words are written in`);
  }
});
