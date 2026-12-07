// T-052.5 (sheet ed-games-a11y-390): colour is not the only sign — the other player's pieces carry a ring inside that
// mine do not, and a target square is dashed. Read from kit.css, rule by rule.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
const body = (selector: string): string | null => {
  const esc = selector.replace(/[.[\]"=()]/g, "\\$&");
  const m = new RegExp(`(?:^|\\n)${esc}\\s*\\{([^}]*)\\}`).exec(css);
  return m ? m[1] : null;
};
const shadow = (decl: string | null) => /box-shadow:\s*([^;]+);/.exec(decl ?? "")?.[1].trim() ?? "";
// the layers of a box-shadow (commas outside parentheses)
const layers = (v: string) => { let d = 0, cur = ""; const out: string[] = []; for (const ch of v) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && d === 0) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };

for (const cls of [".tg-man", ".tg-piece", ".tg-cell"]) {
  test(`${cls}: the other player's piece has a ring inside that mine has not (not only the background)`, () => {
    const base = shadow(body(cls));
    const mine = shadow(body(`${cls}[data-stand="mine"]`)) || base;
    const theirs = shadow(body(`${cls}[data-stand="theirs"]`)) || base;
    assert.ok(theirs, `${cls}[data-stand="theirs"] has no box-shadow`);
    assert.ok(layers(theirs).length > layers(mine).length, `${cls}: theirs (${theirs}) has no ring that mine (${mine}) lacks`);
  });
}

test(".tg-sq2[data-tint]: the target square is dashed, not only tinted", () => {
  const rule = body(".tg-sq2[data-tint]");
  assert.ok(rule, "no .tg-sq2[data-tint] rule");
  assert.match(rule, /dashed/, ".tg-sq2[data-tint] is not dashed");
});

// T-052.8: chess pieces have no kit.css ring (.tg-squares[data-chess] .tg-man drops it), so the other player's piece must
// differ by drawing mode: theirs an outline (sheet fill, thicker stroke), mine solid. Read from ChessPiece in boards.tsx.
test("ChessPiece: theirs is an outline, mine is solid (not only the tone)", () => {
  const src = readFileSync(new URL("./boards.tsx", import.meta.url), "utf8");
  const fn = /function ChessPiece\([\s\S]*?\n\}\n/.exec(src)?.[0] ?? "";
  assert.ok(fn, "ChessPiece not found in boards.tsx");
  assert.match(fn, /fill=\{[^}]*var\(--c-sheet\)[^}]*\}|const fill\b[^\n]*var\(--c-sheet\)/, "ChessPiece: theirs has no outline fill var(--c-sheet), so it is solid like mine");
  assert.match(fn, /stroke=\{[^}]*\}/, "ChessPiece: stroke is not a per-stand expression");
  const widths = [...fn.matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
  assert.ok(widths.some((n) => n >= 0.9 && n <= 2), "ChessPiece: no thicker stroke width (>= 0.9) for theirs");
});
