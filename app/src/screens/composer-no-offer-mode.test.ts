// newdesign4 screen 61 (the phrase with a venue's offer) is removed (owner 07.12, T-053): the phrase composer has no offer mode, and no `offer`
// parameter travels to it. Venues' offer cards in the feed stay; so does a neighbour's offer on a phrase (discount_value).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = (p: string): string => readFileSync(new URL(p, import.meta.url), "utf8");

test("61: Composer and composer-logic have no offer mode", () => {
  const c = src("./Composer.tsx");
  assert.doesNotMatch(c, /ComposerOffer|onOffer|offerChip|offerFields|nearOffers|NearOffer/, "Composer.tsx: screen 61's offer mode is still there");
  assert.doesNotMatch(c, /offer\?: string|offer=/, "Composer.tsx: the offer prop is still there");
  const l = src("./composer-logic.ts");
  assert.doesNotMatch(l, /offerChip|offerFields|nearOffers|NearOffer/, "composer-logic.ts: screen 61's offer logic is still there");
});

test("61: no offer parameter along the way to the composer", () => {
  assert.doesNotMatch(src("../shell/App.tsx"), /openComposer = \(radius: Radius, offer|offer=\{screen\.offer\}|radius, offer\b/, "App.tsx: openComposer still takes an offer");
  assert.doesNotMatch(src("../router.ts"), /at: "composer"; radius: Radius; offer|state\?\.offer|radius\?: Radius; offer\?: string/, "router.ts: the composer's Screen or seatScreen still carry an offer");
  assert.doesNotMatch(src("./Feed.tsx"), /onCompose\?: \(radius: Radius, offer|onCompose\(radius, offer\)/, "Feed.tsx: onSay still carries an offer");
  assert.doesNotMatch(src("./feed-card.tsx"), /onSay\?: \(offer\?: string\)|OfferHand|offer_say|onSay\(card\.id\)/, "feed-card.tsx: onSay still carries an offer");
});

test("61: no texts of screen 61; the cabinet's own offer note stays", () => {
  const i = src("../i18n.ts");
  assert.doesNotMatch(i, /app\.compose\.offer_note|app\.compose\.offers_near|app\.card\.offer_say/, "i18n.ts: a text of screen 61 is still in a dictionary");
  assert.match(i, /app\.cabinet\.offer_note/, "i18n.ts: the cabinet's offer_note is gone");
});
