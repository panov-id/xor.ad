// T-005.2.1/.2.2: the node's refusal of a link or a phone (offer: true) is worded by the ads flag. Without ads the words
// carry no call to make an offer (web.offer.plain); with ads the old words and the button to the advertiser's cabinet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Client } from "../../../depth/core/client.ts";
import { createPhrase } from "../../../depth/web-platform/phrase.ts";

const say = (key: string) => key;
const refusal = { status: 422, body: { error: { code: "moderation_refused", offer: true } } };
const client = {} as unknown as Client;

test("offer refusal words: no ads (and no flag) is web.offer.plain, ads is web.offer.suggested", async () => {
  assert.equal(await createPhrase({ say, lang: "en", ads: false }).refusalWording(client, refusal), "web.offer.plain");
  assert.equal(await createPhrase({ say, lang: "en" }).refusalWording(client, refusal), "web.offer.plain");
  assert.equal(await createPhrase({ say, lang: "en", ads: true }).refusalWording(client, refusal), "web.offer.suggested");
});

test("offer refusal words: both dictionaries carry web.offer.plain", () => {
  for (const l of ["ru", "en"]) {
    const d = JSON.parse(readFileSync(new URL(`../../../web/src/locales/${l}.json`, import.meta.url), "utf8"));
    assert.ok(typeof d["web.offer.plain"] === "string" && d["web.offer.plain"].length > 0, `${l}.json: web.offer.plain`);
  }
});

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("offer refusal view: the button to the cabinet is drawn only with ads; Composer passes the flag both to the words and the view", () => {
  const v = read("./offer-refusal.tsx");
  assert.match(v, /ads && /, "offer-refusal.tsx: the button is not behind the ads flag");
  assert.match(v, /data-testid="offer-make"/, "offer-refusal.tsx: no make-an-offer button");
  assert.match(v, /cabinetAddress\(\)/, "offer-refusal.tsx: the button does not lead to the cabinet");
  assert.match(v, /say\("app\.compose\.make_offer"\)/, "offer-refusal.tsx: the button's words are not from the dictionary");
  const c = read("./Composer.tsx");
  assert.match(c, /createPhrase\(\{ say, lang: LANG, ads: ADS_ON \}\)/, "Composer.tsx: the words do not get the ads flag");
  assert.match(c, /<OfferRefusal ads=\{ADS_ON\}/, "Composer.tsx: the refusal view is not drawn with the flag");
});

// T-005.2.3: the other places where a person writes read the refusal the same way (offerKey) and draw the same view.
import { offerKey, OfferRefused } from "./offer-line.ts";

test("offerKey: offer: true gives plain without ads and suggested with ads; any other refusal gives none", () => {
  const offer = { body: { error: { code: "refused", offer: true } } };
  assert.equal(offerKey(offer, false), "web.offer.plain");
  assert.equal(offerKey(offer, true), "web.offer.suggested");
  for (const ads of [false, true]) {
    assert.equal(offerKey({ body: { error: { code: "refused" } } }, ads), null);
    assert.equal(offerKey({ body: { error: { offer: "yes" } } }, ads), null);
    assert.equal(offerKey({ body: null }, ads), null);
    assert.equal(offerKey({}, ads), null);
    assert.equal(offerKey(null, ads), null);
  }
  assert.equal(new OfferRefused("web.offer.plain").key, "web.offer.plain");
});

test("offer refusal places: all seven read the refusal through offerKey with the ads flag and draw OfferRefusal", () => {
  const places = ["./me/EditName.tsx", "./tables/NewTable.tsx", "./tables/Table.tsx", "./LostSeen.tsx", "./SpotNew.tsx", "./SpotPin.tsx", "./chat-game.tsx"];
  for (const file of places) {
    const s = read(file);
    assert.match(s, /<OfferRefusal ads=\{ADS_ON\} \/>/, `${file}: the refusal view is not drawn with the flag`);
    assert.match(s, /from "(\.\.?\/)+offer-refusal"/, `${file}: OfferRefusal is not imported`);
    if (file !== "./SpotNew.tsx") assert.match(s, /offerKey\([^)]*ADS_ON\)/, `${file}: the refusal is not read through offerKey with the ads flag`);
  }
  assert.match(read("./SpotNew.tsx"), /e instanceof OfferRefused/, "SpotNew.tsx: the thrown offer refusal is not caught");
  assert.match(read("../shell/App.tsx"), /offerKey\(made, ADS_ON\)[\s\S]{0,200}throw new OfferRefused/, "App.tsx: spot-new's create does not throw the offer refusal");
});
