// A complaint taken (feed-card.tsx MoreSheet, panel «noticed»): shown after a 202 with the reference; every text in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("58: a taken complaint is said with its reference", () => {
  const f = read("./feed-card.tsx");
  assert.match(f, /if \(panel === "noticed"\) \{/, "feed-card.tsx: a taken complaint does not show screen 58");
  for (const id of ["noticed", "noticed-lines", "noticed-back"]) assert.ok(f.includes(`data-testid="${id}"`), `feed-card.tsx: no ${id}`);
  assert.match(f, /data-testid="noticed-lines">\{say\("app\.card\.noticed_ref", \{ ref \}\)\}/, "feed-card.tsx: the reference is not shown");
  assert.ok(f.includes("setRef(answer.body.id);\n      setPanel(\"noticed\");"), "feed-card.tsx: screen 58 is not reached after the node takes the complaint");
  const i = read("../i18n.ts");
  for (const k of ["noticed_head", "noticed_ref", "noticed_next", "noticed_back"])
    assert.equal(i.split(`"app.card.${k}":`).length - 1, 2, `i18n.ts: app.card.${k} is not in both languages`);
});
