// T-082.7.2 (audit F06, F07): the feed stands in the nd frame — the pattern behind, the column in a panel, navy head
// buttons, the quiet screen's «say» readable.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FIT_MIN, fitWords } from "./fit-words-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the feed stands in the redesign's frame: the menu, the head, the part that scrolls; the kinds that come over it stay outside", () => {
  const feed = read("./Feed.tsx");
  assert.match(feed, /<RwScreen name="feed" title=\{say\("app\.tab\.feed"\)\} tab="feed" onTab=\{onTab\}/, "Feed.tsx: the feed is not a tab screen of the frame");
  assert.doesNotMatch(feed, /<TabBar|<Rail/, "Feed.tsx: a second menu stands beside the frame's");
  const fill = /<Fill className="k-feed-panel" ref=\{setPanel\}>([\s\S]*?)<\/Fill>/.exec(feed)?.[1] ?? "";
  assert.match(fill, /data-testid="cards"/, "Feed.tsx: the phrases are not in the part that scrolls");
  assert.ok(feed.indexOf('data-testid="feed-head"') < feed.indexOf('<Fill className="k-feed-panel"') && !fill.includes("feed-head"), "Feed.tsx: the head scrolls away with the phrases");
  assert.ok(feed.includes("<FeedKinds ") && !fill.includes("<FeedKinds "), "Feed.tsx: the kinds are inside the part that scrolls");
});

test("kit.css: the feed's panel padding; «say» in the quiet screen is darkened", () => {
  const kit = read("../../tokens/kit.css");
  assert.match(kit, /\.k-feed-panel \{[^}]*padding: 16\u0070x 8\u0070x/, "kit.css: the phone's panel has no 16 px above the head");
  assert.match(kit, /\.k-feed-panel \{ padding: 16\u0070x; \}/, "kit.css: the panel is not 16 px inside from the tablet up");
  assert.match(kit, /\[data-testid="quiet-say"\] \{[^}]*--accent: color-mix\(in srgb, var\(--quiet-accent\) 6[0-2]%, #000\)/, "kit.css: the white «say» is on the bright accent (below 4.5:1)");
});

// a word as wide as `chars` letters of 0.6 of the type's size, in a column of `room`
const words = (chars: number, room: number, size: number) => {
  const el = { dataset: {} as Record<string, string | undefined>, fit: size, clientWidth: room,
    get scrollWidth(): number { return Math.max(room, Math.ceil(chars * 0.6 * (el.dataset.fit === undefined ? size : el.fit))); },
    style: { setProperty: (_: string, v: string) => { el.fit = parseFloat(v); } } };
  return el;
};

test("a word wider than its tile gets a smaller type, not a break; past the floor it breaks, and kit.css does the same", () => {
  const long = words(14, 121, 21);
  fitWords(long, () => 21);
  assert.ok(long.scrollWidth <= long.clientWidth && long.fit === 14 && long.dataset.broken === undefined, `«присоединиться» in 121: size ${long.fit}, width ${long.scrollWidth}`);
  const short = words(6, 121, 21);
  fitWords(short, () => 21);
  assert.equal(short.dataset.fit, undefined, "a word that fits was made smaller");
  const endless = words(80, 121, 21);
  fitWords(endless, () => 21);
  assert.ok(endless.fit === FIT_MIN && endless.dataset.broken === "", "a string past the floor is cut by the tile's edge");
  const kit = read("../../tokens/kit.css");
  assert.match(kit, /\.k-feed-panel \[data-testid="card-open"\] \{ overflow-wrap: normal; hyphens: manual; \}/, "kit.css: the feed's words break mid-word again");
  assert.match(kit, /\[data-fit\] \{ font-size: var\(--fit\) !important; \}/, "kit.css: the fitted size does not beat the tile's inline font");
  assert.match(read("./Feed.tsx"), /useFitWords\(panel\);[\s\S]*ref=\{setPanel\}/, "Feed.tsx: the feed's phrases are not fitted");
});
