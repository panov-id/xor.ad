// The feed's pure part (screens/feed-logic.ts) and the place it looks at (place.ts).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { placeOf } from "../place.ts";
import { offerReportUrl } from "./feed-logic.ts";
import { talkRow, ownFade, ownFaded, ownLeft, cardEntry, cardOf, feedRows, matchesQuery, peerName, sentOf, stepKey, stepOf, STEPS, takedownVerdict, withoutCard, type FeedCard, type Gone, likeOutcome, matchOf, mergePage, offerLabel, RADII, radiusWord, toneOf, UNDO_HIDE_MS, visibleCards, widenedTo, widerRadius, withLike, withoutLike, ownLive } from "./feed-logic.ts";

const c = (id: string, extra: Partial<FeedCard> = {}): FeedCard => ({ id, text: `t${id}`, mode: "alone", lang: "und", like_count: 0, ...extra });

test("widerRadius: the next circle, null at the widest, null for a radius the list does not have", () => {
  assert.equal(widerRadius(300), 1000);
  assert.equal(widerRadius(100), null);
  assert.equal(widerRadius(1000), 3000);
  assert.equal(widerRadius(10000), null);
  assert.equal(widerRadius(7 as never), null);
  assert.deepEqual(RADII, [300, 1000, 3000, 10000]);
});

test("radiusWord: metres below a kilometre, kilometres from it", () => {
  assert.deepEqual(radiusWord(300), { key: "web.feed.m", n: 300 });
  assert.deepEqual(radiusWord(1000), { key: "web.feed.km", n: 1 });
  assert.deepEqual(radiusWord(10000), { key: "web.feed.km", n: 10 });
});

test("visibleCards: a table is not drawn, the card that left is gone, the rest keep their order", () => {
  const items = [c("1"), c("2", { kind: "table" }), c("3"), c("4")];
  assert.deepEqual(visibleCards(items, null).map((x) => x.id), ["1", "3", "4"]);
  const gone: Gone = { why: "hidden", id: "3", handle: "h" };
  assert.deepEqual(visibleCards(items, gone).map((x) => x.id), ["1", "4"]);
});

test("mergePage: the first page replaces, a page after the cursor joins, a card on both pages is drawn once", () => {
  const first = [c("1"), c("2")];
  assert.deepEqual(mergePage([c("9")], first).map((x) => x.id), ["1", "2"]);
  assert.deepEqual(mergePage(first, [c("2"), c("3")], "cursor").map((x) => x.id), ["1", "2", "3"]);
});

test("toneOf: lime, yellow, peach in turn; an offer is coral", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => toneOf(c("x"), i)), ["lime", "yellow", "peach", "lime", "yellow"]);
  assert.equal(toneOf(c("x", { offer: { discount_value: "20 %" } }), 0), "coral");
  assert.equal(toneOf(c("x", { kind: "offer" }), 1), "coral");
});

test("offerLabel: any leading minus is dropped, ours is added", () => {
  for (const given of ["20 %", "-20 %", "−20%", "– 20%"]) assert.match(offerLabel(given), /^−\d/);
  assert.equal(offerLabel("-20 %"), "−20 %");
});

test("likeOutcome: 200 liked, 200 matched with the match, 409 stepped_away, 429 rapid, anything else other", () => {
  assert.deepEqual(likeOutcome(200, { state: "liked" }), { state: "liked" });
  assert.deepEqual(likeOutcome(200, null), { state: "liked" });
  assert.deepEqual(likeOutcome(200, { state: "matched", match_id: "m1" }), { state: "matched", matchId: "m1" });
  assert.deepEqual(likeOutcome(409, { error: { code: "stepped_away" } }), { state: "refused", cause: "stepped_away", status: 409 });
  assert.deepEqual(likeOutcome(409, { error: { code: "no_phrase" } }), { state: "refused", cause: "other", status: 409 });
  assert.deepEqual(likeOutcome(429, undefined), { state: "refused", cause: "rapid", status: 429 });
  assert.deepEqual(likeOutcome(500, "boom"), { state: "refused", cause: "other", status: 500 });
});

test("matchOf: a feed row's match_id opens the card as matched, as a like's answer would; no id, no outcome", () => {
  assert.deepEqual(matchOf(c("1", { match_id: "m1" })), { state: "matched", matchId: "m1" });
  assert.equal(matchOf(c("1")), null);
  assert.equal(matchOf({ match_id: "" }), null);
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /useState<LikeOutcome \| null>\(\(\) => matchOf\(card\)\)/, "feed-card.tsx: the card does not open on the row's match");
});

test("withLike: the card takes one like once, and a liked one stays as it was", () => {
  const once = withLike(c("1", { like_count: 4 }));
  assert.equal(once.like_count, 5);
  assert.equal(once.liked, true);
  assert.equal(withLike(once).like_count, 5);
});

test("the hidden row stands five seconds", () => {
  assert.equal(UNDO_HIDE_MS, 5000);
});

test("placeOf: the web's stored place is read as it is; anything else is no place", () => {
  assert.deepEqual(placeOf('{"lat":41.7,"lon":44.8,"name":"Tbilisi","cc":"GE","source":"city"}'), { lat: 41.7, lon: 44.8, name: "Tbilisi", chosen: true });
  assert.equal(placeOf(null), null);
  assert.equal(placeOf("not json"), null);
  assert.equal(placeOf('{"lat":"41","lon":44,"name":"x"}'), null);
  assert.equal(placeOf('{"lat":41,"lon":44}'), null);
});

test("cardEntry/cardOf: an open card is one history entry deeper and names its card; any other entry names none", () => {
  const e = cardEntry({ gate: "feed", i: 0 }, "p1");
  assert.deepEqual(e, { gate: "feed", i: 1, card: "p1" });
  assert.equal(cardOf(e), "p1");
  assert.equal(cardOf({ gate: "feed", i: 0 }), null);
  assert.equal(cardOf(null), null);
  assert.equal(cardOf({ card: "" }), null);
  assert.deepEqual(cardEntry(null, "p2"), { gate: "feed", i: 1, card: "p2" });
});

test("withoutCard: a stale card entry keeps its place in history but names no card; other entries pass as they are", () => {
  assert.deepEqual(withoutCard({ gate: "feed", i: 1, card: "p1" }), { gate: "feed", i: 1 });
  const plain = { gate: "feed", i: 0 };
  assert.equal(withoutCard(plain), plain);
  assert.equal(withoutCard(null), null);
});

test("matchesQuery: case and edge spaces do not matter, an empty query holds all, a table is found by its name", () => {
  assert.equal(matchesQuery(c("1", { text: "Backgammon in the yard" }), "  BACK "), true);
  assert.equal(matchesQuery(c("1", { text: "Backgammon in the yard" }), "ladder"), false);
  assert.equal(matchesQuery(c("1"), "   "), true);
  assert.equal(matchesQuery(c("2", { kind: "table", text: "", name: "Evening at the yard" }), "evening"), true);
  assert.equal(matchesQuery(c("2", { kind: "table", text: "yard", name: null }), "yard"), false);
});

test("feedRows: tables stay between the phrases, the tones count phrases only, the gone card and the search drop rows", () => {
  const items = [c("1"), c("2", { kind: "table", name: "T" }), c("3"), c("4"), c("5")];
  const rows = feedRows(items, null);
  assert.deepEqual(rows.map((r) => r.card.id), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(rows.map((r) => r.tone), ["lime", null, "yellow", "peach", "lime"]);
  assert.deepEqual(feedRows(items, { why: "blocked", id: "3" }).map((r) => [r.card.id, r.tone]), [["1", "lime"], ["2", null], ["4", "yellow"], ["5", "peach"]]);
  assert.deepEqual(feedRows([c("1", { text: "cat" }), c("2", { text: "dog" }), c("3", { kind: "table", name: "cat table" })], null, "cat").map((r) => r.card.id), ["1", "3"]);
});

test("stepOf: a step of the contract only, on 200 only; the word for it is web.nearby.<step>", () => {
  for (const s of STEPS) assert.equal(stepOf(200, { step: s }), s);
  assert.equal(stepOf(200, { step: "dozens" }), null);
  assert.equal(stepOf(200, { step: 12 }), null);
  assert.equal(stepOf(200, null), null);
  assert.equal(stepOf(429, { step: "tens" }), null);
  assert.equal(stepKey("about_ten"), "web.nearby.about_ten");
});

test("sentOf and takedownVerdict: the id stays only when the node gave one; only 204 is a phrase taken down", () => {
  assert.deepEqual(sentOf({ state: "published", id: "p1" }, "hi"), { state: "published", text: "hi", id: "p1" });
  assert.deepEqual(sentOf({ state: "checking", id: "" }, "hi"), { state: "checking", text: "hi" });
  assert.deepEqual(takedownVerdict(204), { ok: true });
  assert.deepEqual(takedownVerdict(404), { ok: false, status: 404 });
  assert.deepEqual(takedownVerdict(0), { ok: false, status: 0 });
});

test("peerName: the match's own row by the like's match id; a chat with the same id, a blank name or no id say nothing", () => {
  const rows = [{ kind: "chat", id: "m1", name: "Dato" }, { kind: "match", id: "m1", name: "Nino" }, { kind: "match", id: "m2", name: "  " }];
  assert.equal(peerName(rows, "m1"), "Nino");
  assert.equal(peerName(rows, "m2"), null);
  assert.equal(peerName(rows, "m9"), null);
  assert.equal(peerName(rows, undefined), null);
});

// Owner 29.11 (question 23, screen 52): «Open talk» leads into the talk with this neighbour, not to the list of talks.
test("talkRow: the inbox row of this match — the chat once it is one, else the match; none for another id or no id", () => {
  const rows = [{ kind: "match", id: "m1", name: "Nino" }, { kind: "chat", id: "m1", name: "Nino" }, { kind: "match", id: "m2", name: "Dato" }, { kind: "offer_interest", id: "m3" }];
  assert.equal(talkRow(rows, "m1")?.kind, "chat");
  assert.equal(talkRow(rows, "m2")?.kind, "match");
  assert.equal(talkRow(rows, "m3"), null);
  assert.equal(talkRow(rows, "m9"), null);
  assert.equal(talkRow(rows, undefined), null);
});

test("«Open talk»: the card's talk button names the match, Feed looks its row up and App opens that chat or match; both languages have the words", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(feed, /onTalk=\{\(\) => onTab\?\.\("chats"\)\}/, "Feed.tsx: «Open talk» still goes to the list of talks");
  assert.match(feed, /talkRow\(/, "Feed.tsx: the match's row is not looked up");
  const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");
  assert.match(app, /onTalk=\{\(row\) => row\.kind === "chat" \? openChat\(row as unknown as InboxChatRow\) : toMatch\(row as unknown as MatchRow\)\}/, "App.tsx: the feed's talk does not open the chat or the match");
  const i18n = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.match(i18n, /"app\.card\.talk_open": "Открыть беседу"/, "no ru «Open talk»");
  assert.match(i18n, /"app\.card\.talk_open": "Open talk"/, "no en «Open talk»");
});

// Owner 29.11 (OWNER_DECISIONS_RU.md:25, screen 52): the neighbour's age stands by the name; no age, no comma.
test("peerName: «name, age» when the match row has an age, the bare name when it has none or a bad one", () => {
  const rows = [{ kind: "match", id: "a", name: "Nino", age: 34 }, { kind: "match", id: "b", name: "Dato" }, { kind: "match", id: "c", name: "Mari", age: 0 }, { kind: "match", id: "d", name: "Gio", age: "34" }, { kind: "match", id: "e", name: "  ", age: 30 }];
  assert.equal(peerName(rows, "a"), "Nino, 34");
  assert.equal(peerName(rows, "b"), "Dato");
  assert.equal(peerName(rows, "c"), "Mari");
  assert.equal(peerName(rows, "d"), "Gio");
  assert.equal(peerName(rows, "e"), null);
});

// Owner 2026-10-26 (crowd run flow-1026-125809): on a desktop the phrase had no «…», so no report, hide or block.
test("no width hides the phrase's «…»: report, hide and block have no other way in", () => {
  const dir = new URL("../../tokens/", import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith(".css"));
  assert.ok(files.length >= 10, `only ${files.length} token stylesheets found`);
  const css = files.map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  // the «…» is in the head of the card (card-parts.tsx CardHead, data-testid more-menu), and every card draws that head
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  const parts = readFileSync(new URL("./card-parts.tsx", import.meta.url), "utf8");
  assert.match(parts, /<Round icon="more" [^>]*onClick=\{p\.onMore\} data-testid="more-menu"/, "the «…» is gone from the card's head");
  assert.match(card, /<CardHead [^>]*onMore=\{openMore\}/, "the card does not draw the head with the «…»");
  const rules = [...css.matchAll(/([^{}]*more-menu[^{}]*)\{([^}]*)\}/g)];
  for (const [, sel, body] of rules) assert.doesNotMatch(body, /display:\s*none|visibility:\s*hidden/, `${sel.trim()} hides the «…»`);
});

// desktop-1440/3-nearby/feed.svg: the feed's middle panel between the rail and the talks pane, four card columns, no yard picture,
// and no round «write» (the rail's «Say» writes), so no cut in the list panel for it (TAB10, requests/xor-ad-09.md).
test("the feed at 1440: four columns, no yard picture", () => {
  const css = readFileSync(new URL("../../tokens/wide.css", import.meta.url), "utf8");
  const at = css.indexOf("@media (min-width: 1440p" + "x)");
  assert.ok(at >= 0, "wide.css: no 1440 block");
  const wide = css.slice(at);
  assert.match(wide, /\[data-screen="feed"\] \[data-testid="cards"\] \{[^}]*--fd-cols: 4/, "wide.css: the feed at 1440 lost its four columns");
  // newdesign3 (plan A item 3) took the yard picture out of the feed at every width, so no CSS has to hide it at 1440
  assert.doesNotMatch(readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8"), /<Scene\b/, "Feed.tsx: the yard picture is back over the feed");
});

// The quiet and error states are the redesign's state card over the bare places (feed-parts.tsx); the old k-empty markup must not come back.
test("the feed's quiet and error states: the words, the way on, the handles", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8"), parts = readFileSync(new URL("./feed-parts.tsx", import.meta.url), "utf8");
  assert.match(feed, /<FeedQuiet title=\{say\("app\.feed\.quiet_title"\)\}/, "Feed.tsx: the quiet state is not said");
  assert.match(feed, /<FeedOffline title=\{say\("app\.feed\.err_title"\)\}[^\n]*onRetry=\{\(\) => void load\(\)\}/, "Feed.tsx: the error state is not said, or its button asks nothing");
  assert.match(parts, /<Over><Failed [^\n]*onAgain=\{p\.onRetry\} testid="error" againTestid="retry">/, "feed-parts.tsx: the error state lost its card, its handle or its button");
  assert.match(parts, /testid="quiet"/, "feed-parts.tsx: the quiet state has no handle");
  for (const id of ["quiet-say", "wider", "retry-note"]) assert.ok(parts.includes(`data-testid="${id}"`), `feed-parts.tsx: no ${id}`);
  assert.doesNotMatch(feed + parts, /k-empty/, "hand markup k-empty is back");
});

// The loading feed says so and shows the bare places of the tiles, at every width; a next page shows the places alone, under the phrases.
test("the loading feed is the bare places of the tiles, with its words the first time", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8"), parts = readFileSync(new URL("./feed-parts.tsx", import.meta.url), "utf8");
  assert.match(feed, /skeleton && <Ghosts more=\{rows\.length > 0\} \/>/, "Feed.tsx does not draw the ghosts while loading");
  assert.match(parts, /more \? <div data-testid="loading"><Bones kind="tiles"/, "feed-parts.tsx: a next page has no loading handle or no bare places");
  assert.match(parts, /: <Loading>\{say\("rw\.feed\.loading"\)\}<\/Loading>/, "feed-parts.tsx: the first page is not said to be on its way");
  assert.match(readFileSync(new URL("../rw/states.tsx", import.meta.url), "utf8"), /function Loading\([^)]*testid = "loading"/, "rw/states.tsx: <Loading> lost the handle the walks wait for");
});

// The toast after «hide» (feed-parts.tsx FeedHidden); it stands outside the scrolling list.
test("the hidden toast is fed with the undo time, outside the scroller", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  const at = feed.indexOf("<FeedHidden "), close = feed.indexOf("</Fill>");
  assert.ok(at > close && close > 0, "Feed.tsx: the toast scrolls with the list");
  assert.match(feed.slice(at, feed.indexOf("/>", at)), /onUndo=\{bringBack\}[^]*UNDO_HIDE_MS/, "Feed.tsx: the toast lost its undo or its time");
});

// desktop-1920/3-nearby/feed-loading.svg: the root's three columns at 1920 must not split the ghosts (TAB18).
test("the loading ghosts keep two columns across the list at the wide widths", () => {
  const css = readFileSync(new URL("../../tokens/wide.css", import.meta.url), "utf8");
  assert.match(css, /\[data-screen="feed"\] \[data-testid="loading"\] \{[^}]*--fd-cols: 2/, "wide.css: the ghosts follow the root's 3 columns at 1920: pin them to 2");
});

// The head's search and «more» (owner, questionnaire 28.10): search filters the loaded phrases; «more» is a sheet of
// likes I gave, a new table and the place.
test("the feed head searches the loaded phrases and says when none holds the words", () => {
  const src = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(src, /<Round icon="search" [^\n]*onClick=\{\(\) => setQuery\(""\)\} data-testid="search-open"/, "Feed.tsx: no round search button in the head");
  assert.match(src, /feedRows\(items, gone, query \?\? ""\)/, "Feed.tsx: the rows ignore the typed query");
  // the field and «Cancel» are feed-parts.tsx FeedSearchRow
  const row = readFileSync(new URL("./feed-parts.tsx", import.meta.url), "utf8");
  assert.match(src, /<FeedSearchRow q=\{query\}[^\n]*onClose=\{\(\) => setQuery\(null\)\}/, "Feed.tsx: the search cannot be closed");
  assert.match(row, /enterKeyHint="search"[^\n]*data-testid="search"/, "feed-parts.tsx: no search field");
  assert.match(row, /onClick=\{p\.onClose\} data-testid="search-close"/, "feed-parts.tsx: the search cannot be closed");
  assert.doesNotMatch(row, /type="search"/, "feed-parts.tsx: a search-type field draws the browser's cross beside «Cancel»");
  assert.match(src, /data-testid="search-none"[^\n]*app\.feed\.search_none/, "Feed.tsx: an empty search shows the quiet feed instead of «none has it»");
});

test("the feed head's «more» opens a sheet: likes I gave, a new table, the place", () => {
  const src = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(src, /<Round icon="more" [^\n]*openSheet\("menu", <FeedMenu [^\n]*data-testid="feed-more"/, "Feed.tsx: no round «more» in the head");
  const sheet = src.slice(src.indexOf("function FeedMenu"));
  assert.ok(src.includes("function FeedMenu"), "Feed.tsx: no FeedMenu sheet");
  assert.match(sheet, /data-testid=\{m\.id\}/, "FeedMenu: its items carry no testid");
  for (const id of ["menu-likes", "menu-table", "menu-place"]) assert.ok(sheet.includes(`id: "${id}"`), `FeedMenu: no ${id}`);
});

// desktop-1440/3-nearby/my-marks.svg: the likes tab is the feed's frame, the talks' pane at its right (TAB20).
test("the likes screen stands in the feed's frame beside the talks' pane", () => {
  const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");
  assert.match(app, /PANE_BESIDE = new Set<Screen\["at"\]>\(\[[^\]]*"likes"/, "App.tsx: the likes screen has no talks' pane at 1440");
});

// my-marks.svg at 1440/1920 draws the feed's head over the likes: at the desktop the switch turns the feed's body to
// the likes in place (coordinator's call by the sheet, 28.10); the phone keeps the likes screen with its title.
test("at the desktop the likes tab turns the feed's body to the likes under the feed's head", () => {
  const src = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  const likes = readFileSync(new URL("./talks/Likes.tsx", import.meta.url), "utf8");
  assert.match(likes, /export function LikesBody\(/, "Likes.tsx: the likes list is not its own part, the feed cannot show it");
  assert.match(src, /useMinWidth\("--bp-desktop"\)/, "Feed.tsx: the feed does not know the desktop");
  assert.match(src, /onClick=\{\(\) => \(desk \? setLikesTab\(!likesOn\) : onLikes\?\.\(\)\)\} data-testid="seg-likes"/, "Feed.tsx: the likes tab does not turn the body at the desktop and open the screen on the phone");
  assert.match(src, /const likesTab = desk && likesOn/, "Feed.tsx: a window shrunk under the desktop keeps the likes under the feed's head");
  assert.match(src, /onCompose && !likesTab &&/, "Feed.tsx: the «say» button stands over the likes");
  assert.match(src, /<Round icon="hand" [^\n]*aria-pressed=\{likesTab\}/, "Feed.tsx: the switch does not show the likes tab pressed");
  assert.match(src, /likesTab \? <LikesBody client=\{client\} onGo=\{\(\) => setLikesTab\(false\)\}/, "Feed.tsx: the feed's body never turns to the likes, or the empty likes do not lead back to the feed");
  // the empty likes lead back to the feed, the old tile's classes are gone
  assert.match(likes, /<MyMarksEmpty [^\n]*onGo=\{onGo\}/, "Likes.tsx: the empty likes lead nowhere");
  assert.match(likes, /<MyMarksTile /, "Likes.tsx: a liked phrase has no tile");
  assert.doesNotMatch(likes, /className="k-tile"|k-seg|k-panel/, "Likes.tsx: the old look is still drawn");
  const wide = readFileSync(new URL("../../tokens/wide.css", import.meta.url), "utf8");
  assert.match(wide, /\[data-screen="feed"\] \[data-testid="liked"\] \{[^}]*--fd-cols: 2/, "wide.css: the likes in the feed split into the root's 3 columns at 1920");
});

// one's own phrase: its tile among the others and its screen (redesign feed-sent, my-phrase); the strip is gone
test("own phrase: the tile and the screen are wired; the quiet screen hides «write»", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  const my = readFileSync(new URL("./MyPhrase.tsx", import.meta.url), "utf8");
  assert.match(feed, /<OwnTile /, "Feed.tsx: the checking tile (36) is not drawn");
  assert.match(feed, /<MyPhrase /, "Feed.tsx: one's own phrase (37) does not open");
  assert.doesNotMatch(feed, /className="k-note" data-testid="sent"/, "Feed.tsx: the old sent strip is back");
  assert.match(feed, /!likesTab && !quiet && \(/, "Feed.tsx: «write» stands on the quiet screen (spec 26)");
  assert.match(feed, /opensOwnPhrase\(r\.card\.id, r\.card, own, null\)\s*\? <OwnTile /, "Feed.tsx: one's own phrase among the others is not marked as one's own");
  assert.match(my, /<Opened name="my-phrase" [^\n]*data-state=\{checking \? "checking" : "published"\}/, "MyPhrase.tsx: the screen lost its name or its state");
  for (const id of ["my-phrase-tag", "my-phrase-fade", "my-phrase-likes", "my-phrase-note", "takedown-refused"]) assert.ok(my.includes(`data-testid="${id}"`), `MyPhrase.tsx: no ${id}`);
  assert.match(my, /\{onDelete && <Foot><Button kind="danger" [^\n]*onClick=\{onDelete\} data-testid="takedown"/, "MyPhrase.tsx: the phrase cannot be taken down");
});
test("ownLeft and ownFade: minutes rounded up, nothing while checked or past the end, the fill capped", () => {
  assert.deepEqual(ownLeft(3600 + 8400, 3600_000), { h: 2, m: 20, left: 140 });
  assert.deepEqual(ownLeft(61, 0), { h: 0, m: 2, left: 2 });
  assert.equal(ownLeft(undefined, 0), null);
  assert.equal(ownLeft(10, 10_000), null);
  assert.equal(ownFade(130), "50%");
  assert.equal(ownFade(999), "100%");
});

// at 1440+ a phrase opens in the side panel and the feed stays beside it; below, it is a screen and the feed waits under it, hidden
test("feed at 1440: the card opens in the side panel, not over the feed", () => {
  const src = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(src, /const desk = useMinWidth\("--bp-desktop"\);/, "CardScreen has no desktop branch");
  assert.match(src, /<Opened name="card" [^\n]*pane=\{desk\}/, "the card is not the panel's inside at desk");
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8"), parts = readFileSync(new URL("./card-parts.tsx", import.meta.url), "utf8");
  assert.match(feed, /<RwScreen name="feed" [^\n]*aside=\{phraseOpen && desk \? phrase : undefined\}/, "Feed.tsx: the open phrase does not stand in the side panel");
  assert.match(feed, /\{phraseOpen && !desk && phrase\}/, "Feed.tsx: below 1440 the open phrase is not drawn");
  assert.match(feed, /<Covered\.Provider value=\{covered \|\| \(phraseOpen && !desk\)\}>/, "Feed.tsx: below 1440 the feed is not hidden under the phrase, two menus stand");
  assert.match(parts, /if \(pane\) return <div className="rw-feed-side" data-screen=\{name\}/, "card-parts.tsx: in the panel the phrase brings a screen of its own");
});

// desktop 3-nearby offer-card.svg, offer-exit.svg (TAB21): an offer's card carries its venue and a round link button that opens the exit (Offer.tsx) in the card
test("feed: a venue's card shows its promo code, and its menu opens the report page with the offer", () => {
  const src = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(src, /venueOffer && offer\.promo_code \? say\("app\.card\.promo"/, "the promo code a venue gave is not on the card");
  assert.match(src, /window\.open\(reportUrl/, "a venue's menu does not open the report page");
  assert.equal(offerReportUrl("a b", "sosed.place/o/x"), "https://sosed.place/report.html?kind=offer&id=a%20b");
  assert.equal(offerReportUrl("a", "http://127.0.0.1:1/o/x"), "http://127.0.0.1:1/report.html?kind=offer&id=a");
  assert.equal(offerReportUrl("a"), null, "with no storefront the row stays as it was");
});

test("feed: an offer's card has the venue chip and the link to its exit", () => {
  const src = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  const parts = readFileSync(new URL("./card-parts.tsx", import.meta.url), "utf8");
  assert.match(parts, /data-testid="offer-venue">\{p\.venue\}/, "no venue on an offer's card");
  assert.match(src, /<OfferPanel venue=\{venueOffer \? offer\.venue_name/, "the card does not give the panel its venue");
  assert.match(readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8"), /<CardScreen\s+key=\{card\.id\}/, "at 1440 the next tile keeps the last card's outcome");
  assert.match(src, /onClick=\{isVenue \? onOpen : onLike\}/, "a venue offer's tile likes an id that is no feed message");
  assert.match(src, /const venueOffer = card\.kind === "offer" && !!offer;/, "a neighbour's phrase with a discount is taken for a venue's offer");
  // owner 29.11 (question 22, screen 62): «Say it with this offer» is gone; a venue's offer has no hand, a neighbour's discount phrase keeps «I'm in»
  assert.match(src, /\{venueOffer \? null : <><CardHand /, "a venue's offer still has a hand, or a neighbour's discount phrase lost «I'm in», and with it the match");
  assert.doesNotMatch(src, /OfferHand|offer_say/, "feed-card.tsx still draws «Say it with this offer»");
  assert.match(src, /card\.offer\?\.redirect && !card\.offer\.redirect_disabled/, "the link button does not hang on the offer's redirect");
  assert.match(parts, /onClick=\{p\.onLink\} data-testid="offer-link"/, "no link button on an offer's card");
  assert.match(src, /<OfferFoot [^>]*onLink=\{link \? \(\) => setExit\(link\) : undefined\}/, "the link button does not open the exit");
  assert.match(src, /<Offer code=\{exit\} client=\{client\} onBack=\{\(\) => setExit\(null\)\} \/>/, "the link does not open the exit in the card");
  assert.match(src, /desk \? <div className="k-me-pane" data-testid="offer-pane"><InPane\.Provider value=\{true\}>\{page\}/, "at the desktop the exit is not in the pane");
});

// The composer (redesign composer, composer-refused): a screen of the frame at every width; at 1440 App.tsx still seats the feed under it, hidden.
test("the composer is a screen of the frame, one markup at the three widths, not a pane", () => {
  const src = readFileSync(new URL("./Composer.tsx", import.meta.url), "utf8");
  assert.match(src, /<RwScreen name="composer" title=\{label\("app\.compose\.title"\)\} tab="feed" sub onTab=\{actions\.onTab\} data-state=\{refusedLook \? "refused" : undefined\}>/, "the composer is not a screen of the frame, or its refusal has no state");
  assert.doesNotMatch(src, /k-card-pane/, "the composer is still a pane");
  assert.match(readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8"), /<Covered\.Provider value=\{[^}]*composer/, "App.tsx: the feed under the composer is not hidden");
});

test("feed at 1440: App seats the feed under the composer", () => {
  const app = readFileSync(new URL("../shell/App.tsx", import.meta.url), "utf8");
  assert.match(app, /case "composer": return seated \? <>\{wide && feedOf\(seated\)\}<Composer /, "at the desktop the composer drops the feed");
});

// Crowd run flow-1028-223505: at 1920 a phrase open in the right pane left the whole feed inert, rail included, so «Me» could not
// be pressed. The phrase shuts the feed only where it covers it (the phone); feed-card.tsx puts it in the pane from the same desk width.
test("feed at 1440: a phrase in the right pane leaves the feed and its rail live", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /<RwScreen name="feed"[\s\S]{0,600}?\sinert=\{card && !desk \? true : undefined\}/, "Feed.tsx: the feed goes inert under a phrase in the desk pane");
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /const desk = useMinWidth\("--bp-desktop"\)/, "feed-card.tsx: the pane no longer opens at the desk width the feed tests");
});

// The head row of the redesign (docs/design/canvas/redesign/src/feed.html): one markup at the three widths.
test("the feed's head is the redesign's row: the place, the likes, the search, the menu, the help", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  const head = /data-testid="feed-head">([\s\S]*?)<Fill /.exec(feed)?.[1] ?? "";
  assert.match(head, /<Place note=\{radiusText\(radius\)\}[^\n]*onClick=\{radiusSheet\} data-testid="radius-open"[^\n]*data-testid="feed-where">\{placeName\}</, "the head does not show «place · km» or does not open the radius sheet");
  for (const id of ["seg-likes", "search-open", "feed-more", "feed-help"]) assert.match(head, new RegExp(`data-testid="${id}"`), `${id} is lost from the head`);
  assert.doesNotMatch(feed, /k-uhead-lead|k-seg|k-radii/, "the old head's parts are back");
});

// card-in «Take back» (owner 28.10): the like goes back through DELETE /feed/:id/like, the card loses it at once.
test("withoutLike: a liked card gives its like back once, never below none; an unliked one stays", () => {
  const back = withoutLike(c("1", { like_count: 4, liked: true }));
  assert.deepEqual([back.liked, back.like_count], [false, 3], "the taken-back like did not leave the card");
  assert.equal(withoutLike(c("2", { like_count: 0, liked: true })).like_count, 0, "the count went below none");
  const plain = c("3", { like_count: 2 });
  assert.equal(withoutLike(plain), plain, "a card not liked changed");
});

test("the card's «you're here» has the round «Take back» calling unlike, wired from the feed", () => {
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /<CardHandLit label=\{say\("app\.card\.take_back"\)\} off=\{busy \|\| !onUnlike\} onUnlike=\{\(\) => void unlike\(\)\} \/>/, "feed-card.tsx: no «Take back» by «you're here»");
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /client\.unlike\(card\.id\)[\s\S]*?state === "unliked"[\s\S]*?withoutLike\(c\)/, "Feed.tsx does not take the like back through client.unlike");
  assert.match(feed, /onUnlike=\{unlike\}/, "Feed.tsx does not give the card its «Take back»");
  const i18n = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.equal(i18n.split('"app.card.take_back":').length - 1, 2, "app.card.take_back is not in both RU and EN");
});

test("a phrase's card: the hand likes and takes the like back, the talk opens from the both-liked foot", () => {
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /<CardHandLit label=\{say\("app\.card\.take_back"\)\} off=\{busy \|\| !onUnlike\} onUnlike=\{\(\) => void unlike\(\)\} \/>/, "the lit hand does not take the like back");
  assert.match(card, /<CardHand label=\{say\("app\.feed\.im_in"\)\}.*: \(\) => void like\(\)\} \/>/, "the hand does not like");
  assert.match(card, /<CardBothTalk talkText=\{say\("app\.card\.talk_open"\)\} onTalk=\{\(\) => onTalk\?\.\(outcome\.matchId\)\} \/>/, "the both-liked foot does not open this neighbour's talk, as «Open talk»");
  assert.match(readFileSync(new URL("./card-parts.tsx", import.meta.url), "utf8"), /<RwScreen name=\{name\} title=\{title\} tab="feed" sub/, "the tablet's card lost the rail");
  assert.match(card, /onLike=\{need && onSay \? \(\) => open\("card-need", <NeedSheet onSay=\{\(\) => onSay\(\)\} \/>\)/, "card-need: the hand does not open the sheet");
  assert.match(card, /onClick=\{\(\) => \{ close\(\); onSay\(\); \}\} data-testid="need-say">\{say\("app\.card\.need_say"\)\}/, "card-need does not offer to write");
  assert.doesNotMatch(card, /!card\.offer \? phrase/, "an offer's card went back to the kit's drawing");
  const i18n = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  assert.equal(i18n.split('"app.card.both":').length - 1, 2, "app.card.both is not in both RU and EN");
});

// card-need (owner 28.10): the node refuses a like without a live phrase of one's own (relay routes/likes.ts, 409);
// the card knows it ahead from the profile's phrases and offers «Write a phrase» in place of «I'm in».
test("ownLive: a phrase with its end ahead counts, an ended one or one waiting for the queue does not", () => {
  const now = 1_000_000_000_000;
  assert.equal(ownLive(undefined, now), false, "no phrases counted as live");
  assert.equal(ownLive([{}], now), false, "a phrase waiting for the queue counted as live");
  assert.equal(ownLive([{ expires_at: now / 1000 - 1 }], now), false, "an ended phrase counted as live");
  assert.equal(ownLive([{}, { expires_at: now / 1000 + 60 }], now), true, "a live phrase was not seen");
});

test("card-need: the hand opens the sheet that says «say yours first» and offers «Write a phrase»", () => {
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /const need = needPhrase && !lit && !matched && card\.kind !== "offer";/, "feed-card.tsx: card-need is not drawn from needPhrase");
  assert.match(card, /<SheetIn title=\{say\("app\.card\.need_title"\)\} onClose=\{close\}>\s*<p [^>]*data-testid="card-need">\{say\("app\.card\.need"\)\}/, "feed-card.tsx: no «say yours first» sheet");
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /setNeedPhrase\(!ownLive\(p\?\.phrases, Date\.now\(\)\)\)/, "Feed.tsx does not ask the profile for a live phrase");
  assert.match(feed, /needPhrase=\{needPhrase\}\s*onSay=/, "Feed.tsx does not give the card card-need");
  const i18n = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  for (const key of ["app.card.need", "app.card.need_say", "app.card.need_title", "app.card.need_later", "app.card.more_hide", "app.card.more_hide_sub", "app.card.more_notice_sub", "app.card.more_block_sub"]) assert.equal(i18n.split(`"${key}":`).length - 1, 2, `${key} is not in both RU and EN`);
});

// Owner 29.11 (OWNER_DECISIONS_RU.md, question 19, screen 53): «Write a phrase» stands on the card itself, without pressing the hand.
test("card-need: «Write a phrase» is a button on the card, shown while need holds, calling onSay without the sheet", () => {
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  const m = /\{need && onSay && \(<[^]*?data-testid="card-need-say"[^]*?\)\}/.exec(card);
  assert.ok(m, "feed-card.tsx: no «Write a phrase» button on the card while need holds");
  assert.match(m[0], /onClick=\{\(\) => onSay\(\)\}/, "the card's «Write a phrase» does not call onSay");
  assert.match(m[0], /say\("app\.card\.need_say"\)/, "the card's button has not the sheet's «Write a phrase» words");
  assert.doesNotMatch(m[0], /open\("card-need"/, "the card's button goes through the sheet");
});

test("widenedTo: the node's grown circle is said, the asked one is not (relay routes/feed.ts:620)", () => {
  assert.equal(widenedTo(1000, { radius_used: 25000 }), 25000, "a page from 25 km passed for the asked 1 km");
  assert.equal(widenedTo(1000, {}), null, "a page in the asked circle was said to be wider");
  assert.equal(widenedTo(1000, { radius_used: 1000 }), null, "the asked circle was said to be wider");
  assert.equal(widenedTo(1000, { radius_used: "25000" }), null, "a radius_used that is not a number was trusted");
});

test("widened feed: the screen says the wider circle on the first page, the card marks a far phrase", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /if \(!after\) \{ const w = widenedTo\(radius, page.*?setWidened\(w\); noteWidened\(radius, w\);/, "Feed.tsx does not read radius_used from the first page, or does not hand it to the place map (screen 29)");
  assert.match(feed, /data-testid="feed-widened"[^>]*>\{say\("app\.feed\.widened"/, "Feed.tsx does not say the wider circle");
  const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  assert.match(card, /card\.farther_than_asked \? ` · \$\{say\("app\.feed\.farther"\)\}`/, "feed-card.tsx does not mark a far phrase");
  const i18n = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  for (const key of ["app.feed.widened", "app.feed.farther"]) assert.equal(i18n.split(`"${key}":`).length - 1, 2, `${key} is not in both RU and EN`);
});

// The panel's round cut for the write button showed on the 390 shot; the archive has no such cut.
test("the feed's panel is not cut under the write button", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(feed, /data-fab/, "Feed.tsx: the panel is cut for the round button again; the archive draws no cut");
});

test("ownFaded: only past a known end; a phrase still checked has none", () => {
  assert.equal(ownFaded(undefined, 5000), false);
  assert.equal(ownFaded(6, 5000), false);
  assert.equal(ownFaded(5, 5000), true);
});

// T-046.4 (canvas td-oq-49-1440, td-oq-50-1440): at the desktop the likes carry their own head in the feed's column: back, «Liked», the live «?».
test("T-046.4 at the desktop the likes have their own head over LikesBody: back to the feed, the title, the «?» with the same sheet", () => {
  const src = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(src, /import \{ useLikesHelp \} from "\.\/talks\/likes-help"/, "Feed.tsx: the «?» of the likes has no help sheet");
  const head = /\{likesTab \? \(\s*(<Top [\s\S]*?)<\/Top>/.exec(src)?.[1] ?? "";
  assert.match(head, /onBack=\{\(\) => setLikesTab\(false\)\}/, "Feed.tsx: the likes head's back does not return to the feed");
  assert.match(head, /title=\{say\("app\.likes\.title"\)\}/, "Feed.tsx: the likes head has no title");
  assert.match(head, /<Round kind="help" label=\{say\("app\.help\.label"\)\} onClick=\{likesHelp\} data-testid="likes-help"/, "Feed.tsx: the likes head's «?» is not live");
  assert.match(head, /data-testid="likes-count">\{likesCount\}/, "Feed.tsx: the likes head does not show the count");
  assert.match(src, /<LikesBody client=\{client\} onGo=\{\(\) => setLikesTab\(false\)\} onCount=\{setLikesCount\}/, "Feed.tsx: the likes head does not get the count");
});
