// T-082.7.2 (audit F06, F07): the feed stands in the nd frame — the pattern behind, the column in a panel, navy head
// buttons, the quiet screen's «say» readable.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { FIT_MIN, fitWords } from "./fit-words-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the feed is an nd screen and its head and list stand in one nd-panel; the fixed scroll heads stay outside it", () => {
  const feed = read("./Feed.tsx");
  assert.match(feed, /<main className="k-screen nd-screen" data-screen="feed"/, "Feed.tsx: the feed is not an nd-screen");
  const panel = /<div className="nd-panel k-feed-panel"[^>]*>([\s\S]*?)\n {10}<\/div>/.exec(feed)?.[1] ?? "";
  assert.match(panel, /<header data-testid="feed-head">[\s\S]*<section className="k-body">[\s\S]*<\/section>/, "Feed.tsx: the head and the list are not in the panel");
  assert.doesNotMatch(panel, /<FeedScroll(Head|UpScreen)|<TabBar/, "Feed.tsx: a fixed head or the bar is inside the panel, whose blur would hold it");
});

test("kit.css: the feed's pattern, panel padding, rail-level top and navy head buttons; «say» in the quiet screen is darkened", () => {
  const kit = read("../../tokens/kit.css");
  assert.match(kit, /main\.nd-screen\[data-screen="feed"\] \{ background: var\(--kit-scr-bg\); \}/, "kit.css: the feed has no pattern behind");
  assert.match(kit, /\.k-feed-panel \{[^}]*padding: 16px 8px/, "kit.css: the phone's panel has no 16 px above the head");
  assert.match(kit, /\.k-feed-panel \{ padding: 16px; \}/, "kit.css: the panel is not 16 px inside from the tablet up");
  assert.match(kit, /> \.k-col:has\(> \.tabbar\.nd-nav-tablet\) \{ padding-left: var\(--rail-tab-clear\); \}/, "kit.css: the panel does not keep 16 px off the tablet's rail");
  assert.match(kit, /main\[data-screen="feed"\] \.k-uhead-btn \{[^}]*background: var\(--kit-d-0680d9\)/, "kit.css: the search and «…» are black circles again");
  assert.match(kit, /\[data-testid="quiet-say"\] \{[^}]*--accent: color-mix\(in srgb, var\(--quiet-accent\) 6[0-2]%, #000\)/, "kit.css: the white «say» is on the bright accent (below 4.5:1)");
});

// T-082.7.9: the rail at 1440 lay over every k-screen that was no <Screen> (likes, Me's sub-pages, the offer's states).
/** Where each <Rail>/<TabBar> of a kit screen (no nd-screen) stands: the chain of tags between the screen's <main> and it. */
function railChains(tsx: string): string[] {
  const chains: string[] = [];
  const open: string[] = [];
  const src = tsx.replace(/=>/g, "  ").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
  for (const m of src.matchAll(/<(\/?)(main|Screen|div|section|header|Rail|TabBar)\b((?:[^<>{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*?)(\/?)>/g)) {
    const [, close, tag, attrs, self] = m;
    if (close) { if (open.length) open.pop(); continue; }
    if (tag === "Rail" || tag === "TabBar") { if (open.length) chains.push(open.slice(1).join(" ")); continue; }
    if (self) continue;
    if (open.length) open.push(/className="[^"]*\bk-col\b/.test(attrs) ? ".k-col" : tag);
    else if ((tag === "main" || tag === "Screen") && /k-screen/.test(attrs) && !/nd-screen/.test(attrs)) open.push(tag);
  }
  return chains;
}

test("at the desktop every kit screen with the rail keeps off it: one rule, and every rail stands where the rule looks", () => {
  const wide = read("../../tokens/wide.css");
  const rule = /\.screen\.k-screen, \.k-screen\.k-screen:where\(:has\(> \.tabbar, > \.k-col > \.tabbar\):not\(\.nd-screen, \.k-me-pane \*\)\) \{[^}]*padding:[^;}]*var\(--panel-left\);/;
  assert.match(wide, rule, "wide.css: a kit screen that is no <Screen> (likes, Me's sub-pages) lies under the rail at 1440");
  assert.doesNotMatch(wide, /\.k-col \{ padding: \S+ \S+ \S+ [\d.]+p[x]/, "wide.css: a column's left is a number, not the rail's var(--panel-left)");
  const root = new URL("../", import.meta.url);
  const found: string[] = [];
  for (const file of readdirSync(root, { recursive: true }) as string[]) {
    if (!file.endsWith(".tsx")) continue;
    for (const chain of railChains(readFileSync(new URL(file, root), "utf8"))) {
      found.push(file);
      assert.ok(chain === "" || chain === ".k-col", `${file}: the rail stands in «${chain}», wide.css looks only at the screen and its .k-col`);
    }
  }
  for (const file of ["screens/talks/Likes.tsx", "screens/me/parts.tsx"]) assert.ok(found.includes(file), `the scan sees no rail in ${file}`);
});

test("at the desktop the two PIN screens' words are not squeezed by the pad: 840 for change-pin, one column for reset", () => {
  const wide = read("../../tokens/wide.css");
  assert.match(wide, /\[data-screen="change-pin"\]\[data-width="laptop"\] \.wideapp \{ max-width: 840p[x] !important; \}/, "wide.css: the change-pin words are 28 wide again");
  assert.match(wide, /\[data-screen="reset"\] \.k-me-reset > div \{ flex-wrap: wrap;/, "wide.css: the reset pad and words cannot stand in one column");
  assert.match(wide, /\[data-screen="reset"\] \.k-me-reset > div > div:first-child \{ min-width: 280p[x] !important; \}/, "wide.css: the reset words are squeezed under 280");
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
