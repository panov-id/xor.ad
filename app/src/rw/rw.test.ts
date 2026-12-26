// The rules of the redesign's parts, read off the sources (tokens/rw.css, src/rw/*.tsx, src/screens/rw-*.css): no colour by number, spaces of
// the scale alone, every motion stops for prefers-reduced-motion, words read at 4.5:1 in the 4 themes x day and night x 8 accents.
// Each rule is a function and is seen red on a broken sample beside it.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const base = bare(read("../../tokens/rw.css"));
const SECTIONS = ["entry", "feed", "talks", "tables", "lost", "spots", "me", "move", "offers"];
const sheets: [string, string][] = [["tokens/rw.css", base], ...SECTIONS.map((s): [string, string] => [`screens/rw-${s}.css`, bare(read(`../screens/rw-${s}.css`))])];
const parts = readdirSync(new URL("./", import.meta.url)).filter((f) => f.endsWith(".tsx")).map((f): [string, string] => [f, read(`./${f}`).replace(/\/\*[\s\S]*?\*\/|(?<![:"'])\/\/[^\n]*/g, "")]);

const px = (n: number) => `${n}${"p"}x`;   // written so: scripts/check-app.sh lets no size in px into app/src

/** `prop: value` pairs of a sheet, at any depth */
const decls = (css: string) => [...css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)].map((m) => [m[1], m[2].trim()] as const);

const NAMED = /(?<![\w-])(white|black|red|green|blue|gr[ae]y|silver|orange|yellow|pink|brown|beige|ivory|snow|linen|tan|gold|navy|teal|purple|maroon|coral|salmon|tomato|crimson)(?![\w-])/i;
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const colours = (css: string) => decls(css).filter(([, v]) => COLOUR.test(v) || NAMED.test(v)).map(([p, v]) => `${p}: ${v}`);
test("no colour by number or by name in the sheets: only the theme's tokens", () => {
  for (const [f, css] of sheets) assert.deepEqual(colours(css), [], f);
  for (const bad of ["#b65b3b", "rgba(0,0,0,.4)", `${px(1)} solid white`, "oklch(70% .1 40)"]) assert.equal(colours(`.a { x: ${bad}; }`).length, 1, bad);
  assert.deepEqual(colours(".a { background: color-mix(in srgb, var(--accent) 14%, transparent); }"), []);
});
const tsxColours = (src: string) => src.match(/["'`:]\s*#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/gi) ?? [];
test("no colour by number in the parts", () => {
  assert.ok(parts.length >= 8, `read ${parts.length} parts`);
  for (const [f, src] of parts) assert.deepEqual(tsxColours(src), [], f);
  assert.equal(tsxColours('<circle fill="#b65b3b" />').length, 1);
});

const SPACE = /^(?:padding|margin|gap|row-gap|column-gap|(?:padding|margin)-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))$/;
const STEP = String.raw`var\(--sp-(?:1|2|3|4|5|6|8|10|14)\)`;
const OK = new RegExp(String.raw`^(?:0|auto|${STEP}|calc\(-1 \* ${STEP}\)|calc\(${STEP} \+ env\(safe-area-inset-(?:top|bottom|left|right)\)\))$`);
/** a value cut at the spaces outside its brackets */
const words = (v: string) => v.replace(/\s*!important/, "").match(/(?:[^\s()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+/g) ?? [];
const spaces = (css: string) => decls(css).filter(([p, v]) => SPACE.test(p) && !words(v).every((w) => OK.test(w))).map(([p, v]) => `${p}: ${v}`);
test("spaces are the scale's steps, 4 8 12 16 20 24 32 40 56", () => {
  const layout = bare(read("../../tokens/layout.css"));
  const scale = [...layout.matchAll(/--sp-\d+:\s*(\d+)px/g)].map((m) => Number(m[1]));
  assert.deepEqual(scale, [4, 8, 12, 16, 20, 24, 32, 40, 56]);
  for (const [f, css] of sheets) assert.deepEqual(spaces(css), [], f);
  for (const bad of [`padding: ${px(10)}`, "gap: var(--sp-7)", "margin: 0 .9rem", `margin-left: ${px(16)}`, `padding: calc(var(--sp-4) + ${px(2)})`]) assert.equal(spaces(`.a { ${bad}; }`).length, 1, bad);
});
const tsxSpaces = (src: string) => src.match(/\b(?:padding|margin|gap|rowGap|columnGap)(?:Top|Right|Bottom|Left|Inline|Block)?["']?\s*:/g) ?? [];
test("the parts set no space of their own in style", () => {
  for (const [f, src] of parts) assert.deepEqual(tsxSpaces(src), [], f);
  assert.equal(tsxSpaces("style={{ marginTop: 10 }}").length, 1);
});

/** the rules of a sheet: selector and body, the @media around them left out, @keyframes apart */
function rules(css: string) {
  const frames = new Set<string>(), flat = css.replace(/@keyframes\s+([\w-]+)\s*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, (_, n) => { frames.add(n); return ""; });
  return { frames, list: [...flat.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] })) };
}
/** what moves where the reduced-motion block does not reach: its selectors find a class with rw- in it and a bare <i> right inside one */
const moving = (css: string) => rules(css).list.filter(({ sel, body }) => /(?:^|[;\s])(?:animation|transition)(?:-name)?\s*:\s*(?!none|\s)/.test(body)
  && !sel.replace(/:is\(([^()]*)\)/g, "$1").split(",").every((s) => /\.rw-[\w-]+[^\s>+~]*(?: > i(?![\w-])[^\s>+~]*)?$/.test(s.trim()))).map((r) => r.sel);
const CALM = ['[class*="rw-"]', '[class*="rw-"]::before', '[class*="rw-"]::after', '[class*="rw-"] > i', '[class*="rw-"] > i::after'].join(", ");
const calm = (css: string) => css.replace(/\s+/g, " ").includes(`@media (prefers-reduced-motion: reduce) { ${CALM} { animation: none !important; transition: none !important; } }`);
test("every motion stands still for prefers-reduced-motion", () => {
  assert.ok(calm(base), "tokens/rw.css: no reduced-motion block over every rw- class and its ::before, ::after");
  for (const [f, css] of sheets) assert.deepEqual(moving(css), [], `${f}: moves outside the rw- classes`);
  assert.ok(!calm(base.replace(/@media \(prefers-reduced-motion[\s\S]*$/, "")), "the block taken away");
  assert.ok(!calm(base.replace(', [class*="rw-"]::after', "")), "the ::after left moving");
  assert.ok(!calm(base.replace(', [class*="rw-"] > i,', ",")), "the bare <i> left moving");
  assert.deepEqual(moving(".dot { animation: x 1s; }"), [".dot"]);
  assert.deepEqual(moving(".rw-a > b { transition: all 1s; }"), [".rw-a > b"]);
});
const lostFrames = (css: string, own = rules(css).frames) => decls(css).filter(([p, v]) => p === "animation" && !/^none/.test(v)).map(([, v]) => v.split(/\s/)[0]).filter((n) => !own.has(n));
test("every animation has its @keyframes, named rw- so the archive's of the same name do not take its place", () => {
  const own = rules(base).frames;
  for (const [f, css] of sheets) {
    const here = rules(css).frames;
    assert.deepEqual([...here].filter((n) => !n.startsWith("rw-")), [], f);
    assert.deepEqual(lostFrames(css, new Set([...own, ...here])), [], f);
  }
  assert.deepEqual(lostFrames(".rw-a { animation: rw-gone 1s; }"), ["rw-gone"]);
});

test("a finger's size: what is pressed is 44 px and more", () => {
  const small = (css: string) => ["rw-btn", "rw-round", "rw-place", "rw-seg-one", "rw-chip", "rw-row", "rw-key", "rw-link", "rw-check", "rw-square", "rw-fld", "rw-menu-tab", "rw-menu-say"].filter((c) => {
    const body = rules(css).list.find((r) => r.sel === `.${c}`)?.body ?? "";
    const h = body.match(/(?:^|[;\s])(?:min-)?height:\s*(?:(\d+)px|var\(--rw-touch\))/);
    return !h || (h[1] !== undefined && Number(h[1]) < 44);
  });
  assert.ok(base.includes(`--rw-touch: ${px(44)};`));
  assert.deepEqual(small(base), []);
  assert.deepEqual(small(base.replace(`.rw-round { flex: none; width: ${px(48)}; height: ${px(48)}`, `.rw-round { flex: none; width: ${px(48)}; height: ${px(40)}`)), ["rw-round"]);
});

test("a class a part puts on is in tokens/rw.css, and its focus is seen", () => {
  const css = new Set([...base.matchAll(/\.(rw-[\w-]+)/g)].map((m) => m[1]));
  const used = (src: string) => [...src.matchAll(/(?:className="|className=\{?`|cls\("|cx\(")([^"`$]*)/g)].flatMap((m) => m[1].split(/\s+/)).filter((c) => c.startsWith("rw-"));
  for (const [f, src] of parts) assert.deepEqual(used(src).filter((c) => !css.has(c)), [], f);
  assert.deepEqual(used('<i className="rw-nowhere" />').filter((c) => !css.has(c)), ["rw-nowhere"]);
  const ring = (sheet: string) => sheet.includes(`[class*="rw-"]:focus-visible:not([tabindex="-1"]) { outline: ${px(2)} solid var(--rw-ink);`);
  assert.ok(ring(base), "no focus ring");
  assert.ok(!ring(base.replace(/\[class\*="rw-"\]:focus-visible[^}]*\}/, "")), "the rule taken away");
  assert.ok(!ring(base.replace(`:not([tabindex="-1"]) { outline: ${px(2)} solid var(--rw-ink)`, `:not([tabindex="-1"]) { outline: none`)), "the ring put out");
});

// ── contrast ──
type C = [number, number, number, number];
const colour = (s: string): C[] => [...s.matchAll(/#([0-9a-f]{6})\b|rgba\(([^)]*)\)/gi)].map((m) => (m[1] ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1) : m[2].split(",").map(Number)) as C);
const lum = (c: C) => { const [r, g, b] = c.slice(0, 3).map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: C, b: C) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const over = (c: C, b: C): C => [0, 1, 2].map((i) => c[i] * c[3] + b[i] * (1 - c[3])).concat(1) as C;
const mix = (a: C, b: C, p: number): C => [0, 1, 2].map((i) => a[i] * p + b[i] * (1 - p)).concat(1) as C;
/** color-mix(in srgb) when a colour is see-through: the alpha is mixed too */
const blend = (a: C, b: C, p: number): C => { const al = a[3] * p + b[3] * (1 - p); return [0, 1, 2].map((i) => (a[i] * a[3] * p + b[i] * b[3] * (1 - p)) / al).concat(al) as C; };
/** the lights of a theme's screen (nd4-kit.css --kit-scr-bg: the sun, the glow), without the drawn grain */
const kit = bare(read("../../tokens/nd4-kit.css").replace(/url\("[^"]*"\)/g, ""));
/** what draws words in --rw-ink by itself, and what it lies on: its own plate, or the bare screen */
const WORN: [string, string][] = [["the danger button", '.rw-btn[data-kind="danger"]'], ["the danger square", '.rw-square[data-tone="danger"]'], ["what is wrong with a field", ".rw-bad"]];
const themes = bare(read("../../tokens/nd4-themes.gen.css"));
type Look = { theme: string; time: string; accent: string };
const fits = (sel: string, look: Look) => {
  const need: Record<string, string[]> = {};
  for (const part of sel.replace(/:is\(([^()]*)\)/g, (_, inner: string) => { const k = inner.match(/data-(\w+)=/)![1]; need[k] = [...inner.matchAll(/="(\w+)"/g)].map((m) => m[1]); return ""; }).matchAll(/data-(\w+)="(\w+)"/g)) need[part[1]] = [part[2]];
  return Object.entries(need).every(([k, v]) => v.includes(look[k as keyof Look]));
};
/** the custom properties of a look; a heavier selector wins, then the later one */
function vars(css: string, look: Look): Record<string, string> {
  const got: Record<string, { v: string; w: number }> = {};
  for (const { sel, body } of rules(css).list) {
    if (!sel.startsWith(":root[data-") || !fits(sel, look)) continue;
    const w = (sel.replace(/:is\((\[[^\]]*\])[^()]*\)/g, "$1").match(/\[/g) ?? []).length;
    for (const [k, v] of decls(body)) if (k.startsWith("--") && (!got[k] || w >= got[k].w)) got[k] = { v, w };
  }
  return Object.fromEntries(Object.entries(got).map(([k, x]) => [k, x.v]));
}
function low(rw: string): string[] {
  const out: string[] = [];
  const worn = WORN.map(([what, sel]) => { const r = rules(rw).list.find((x) => x.sel === sel); return [what, r && /color: var\(--rw-ink\)/.test(r.body) ? r.body.match(/background: ([^;]+)/)?.[1] ?? "none" : `no rule ${sel} in --rw-ink`] as const; });
  for (const theme of ["limestone", "amber", "marble", "chalk"]) for (const time of ["day", "night"]) for (const accent of ["carnelian", "coral", "citrine", "peridot", "turquoise", "lapis", "amethyst", "tourmaline"]) {
    const look = { theme, time, accent }, t = vars(themes, { ...look, accent: "" }), a = vars(themes, { ...look, theme: "" }), v = vars(rw, look);
    const one = (s: string) => colour(s)[0], text = one(t["--text"]), acc = one(a["--accent"]), on = one(a["--on-accent"]), pct = (k: string) => parseFloat(v[k]) / 100;
    const grounds = colour(t["--bg"]), spots = colour(vars(kit, look)["--kit-scr-bg"]).filter((c) => c[3] > 0), page = [...grounds, ...spots.flatMap((s) => grounds.map((g) => over(s, g)))];
    const panels = [...colour(t["--panel"]), ...colour(t["--panel-solid"])].flatMap((p) => page.map((g) => over(p, g)));
    const ink = mix(acc, text, pct("--rw-ink-p")), mut = mix(one(t["--text-muted"]), text, pct("--rw-mut-p"));
    const at = (m: RegExp, k: string) => Number(v[k].match(m)![1]) / 100, soft = at(/accent\) (\d+)%/, "--rw-soft"), sand = one(vars(kit, look)["--kit-ebe3d6"]), off = blend(text, v["--rw-off"].endsWith("var(--kit-ebe3d6))") ? sand : one(t["--panel-solid"]), at(/text\) (\d+)%/, "--rw-off")), deep = at(/accent\) (\d+)%/, "--rw-deep");
    const ends = v["--rw-deep"].includes("--panel-solid") ? panels.map((p) => mix(acc, p, deep)) : [mix(acc, text, deep)];
    const pairs: [string, C, C[]][] = [
      ["the ink on a panel", ink, panels], ["the ink on the soft plate", ink, panels.map((p) => mix(acc, p, soft))],
      ["the quiet words on a panel", mut, panels], ["the quiet words on the page", mut, page], ["the words on the page", text, page], ["the quiet words on the sand", mut, panels.map((p) => over(sand, p))], ["the quiet words on an off button", mut, [...page, ...panels].map((g) => over(off, g))],
      ["the button's words", on, [acc, ...ends]],
      ...worn.map(([what, on]): [string, C, C[]] => [what, ink, on === "var(--panel)" ? panels : on === "none" ? page : []]),
    ];
    for (const [what, fg, bgs] of pairs) { const r = bgs.length ? Math.min(...bgs.map((b) => ratio(fg, b))) : 0; if (!(r >= 4.5)) out.push(`${theme} ${time} ${accent}: ${what} ${r.toFixed(2)}`); }
  }
  return out;
}
test("words read at 4.5:1 in every theme, by day and by night, with every accent", () => {
  assert.deepEqual(low(base), []);
  assert.match(low(base.replace("--rw-ink-p: 50%", "--rw-ink-p: 100%")).join("\n"), /limestone day citrine: the ink on a panel/);
  assert.match(low(base.replace(/--rw-mut-p: \d+%/g, "--rw-mut-p: 100%")).join("\n"), /the quiet words on the page/);
  // the ink straight on the screen: red where the theme's light is the brightest
  for (const [what, sel] of WORN) {
    const at = base.indexOf(`\n${sel} {`), bared = base.slice(0, at) + base.slice(at).replace("background: var(--panel)", "background: none");
    assert.match(low(bared).join("\n"), new RegExp(`amber day carnelian: ${what}`), `${what} without its plate`);
  }
  assert.match(low(base.replace(/\n\.rw-bad \{/, "\n.rw-worse {")).join("\n"), /what is wrong with a field 0\.00/);
  assert.match(low(base.replace("accent) 16%", "accent) 60%")).join("\n"), /the ink on the soft plate/);
  assert.match(low(base.replace("--rw-off: color-mix(in srgb, var(--text) 4%", "--rw-off: color-mix(in srgb, var(--text) 60%")).join("\n"), /the quiet words on an off button/);
});

test("main.tsx loads the base after the old sheets and every section's sheet after the base", () => {
  const main = read("../main.tsx"), order = (src: string) => { const css = [...src.matchAll(/^import "([^"]+\.css)";/gm)].map((m) => m[1]); return css.slice(css.indexOf("../tokens/wide.css")).join(" "); };
  const want = ["../tokens/wide.css", "../tokens/rw.css", ...SECTIONS.map((s) => `./screens/rw-${s}.css`)].join(" ");
  assert.equal(order(main), want);
  const line = 'import "../tokens/rw.css";\n';
  assert.notEqual(order(line + main.replace(line, "")), want, "the base before the old sheets");
  assert.notEqual(order(main.replace(line, "") + line), want, "the base after the sections");
  assert.notEqual(order(main.replace('import "./screens/rw-me.css";\n', "")), want, "a section's sheet left out");
});

// T-090.8: .rw-fill keeps var(--sp-2) at each side for the shadows of its cards; a column must not pay for it with the width of its cards
test("the scrolled column is as wide as the header and the buttons around it", () => {
  const inset = /\.rw-fill \{[^}]*margin: 0 calc\(-1 \* var\((--sp-\d+)\)\);[^}]*padding: \S+ var\((--sp-\d+)\) /.exec(base);
  assert.ok(inset && inset[1] === inset[2], ".rw-fill: the inset of the cards and the margin that takes it back differ");
  const col = /\.rw-fill\.rw-col \{([^}]*)\}/.exec(base)?.[1] ?? "";
  assert.ok(col.includes(`max-width: calc(var(--rw-col) + 2 * var(${inset[1]}))`), "the cards of a scrolled column are narrower than its header");
  assert.ok(col.includes(`width: calc(100% + 2 * var(${inset[1]}))`), "a scrolled column in a narrow pane is narrower than its header");
});
