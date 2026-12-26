// Screen 103 tables-watch, redesign tables.html tables-filled: a full table is the list's card with «watch» in place of «sit».
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("103: table-row.tsx says «watch» on a table with every seat taken, dots one per seat, filled where someone sits", () => {
  const row = read("./table-row.tsx");
  assert.match(row, /const act = solo \? say\("app\.tables\.join"\) : c\.seated >= c\.seats \? say\("app\.tables\.watch"\) : say\("app\.tables\.sit"\);/, "a full table does not say «watch»");
  assert.match(row, /<span className="rw-tables-act">\{act\}<\/span>/, "the word is not on the card");
  assert.match(row, /<Dots seated=\{c\.seated\} seats=\{c\.seats\} watching=\{c\.watching\} \/>/, "the seat dots are lost");
  assert.match(read("./parts.tsx"), /Array\.from\(\{ length: Math\.max\(1, seats\) \}, \(_, i\) => <i key=\{i\} data-on=\{i < seated \? "" : undefined\} \/>\)/, "the dots are not one per seat, or not filled where someone sits");
});
