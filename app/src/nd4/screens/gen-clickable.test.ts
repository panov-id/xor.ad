// Every thing the archive draws as a button (class btn, cta) in a generated screen must be one for a screen reader and a keyboard:
// a role, a place in the Tab order, the keys; or a real link, or hidden from both. The set is read from the disk, so a new screen is covered.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => f.endsWith(".gen.tsx") && !f.startsWith("raw/")); // raw/ = unwired drafts of the raw pass; a family wires them

/** The opening tags of JSX: a tag ends at the first `>` outside quotes and braces. */
export function openings(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/<[a-z][a-z0-9]*\s/g)) {
    let depth = 0, quote = "", i = m.index + m[0].length;
    for (; i < src.length; i++) {
      const c = src[i];
      if (quote) { if (c === quote) quote = ""; continue; }
      if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0 && src[i - 1] !== "=") break;
    }
    out.push(src.slice(m.index, i + 1));
  }
  return out;
}

export function bareButtons(src: string): string[] {
  return openings(src).filter((t) => /className="[^"]*\b(btn|cta)\b/.test(t)).filter((t) => {
    if (/aria-hidden=/.test(t) || /^<a\s/.test(t) || /^<button\s/.test(t)) return false;
    return !(/role=/.test(t) && /tabIndex=/.test(t) && /onKeyDown=/.test(t));
  });
}

test("the check sees a bare button and passes a wired one", () => {
  assert.equal(bareButtons('<span className="btn" style={{ a: 1 }}>x</span>').length, 1);
  assert.equal(bareButtons('<span role="button" tabIndex={0} onKeyDown={(e) => e} className="btn">x</span>').length, 0);
});

test("generated screens: every drawn button is a button", () => {
  const bad: string[] = [];
  let seen = 0;
  for (const f of files) {
    const src = readFileSync(join(root, f), "utf8");
    seen += openings(src).filter((t) => /className="[^"]*\b(btn|cta)\b/.test(t)).length;
    for (const t of bareButtons(src)) bad.push(`${f}: ${t.slice(0, 70)}`);
  }
  console.log(`clickable coverage: ${seen - bad.length} of ${seen} in ${files.length} files`);
  assert.deepEqual(bad, []);
});
