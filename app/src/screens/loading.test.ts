import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("T-090 loading: the name card over the window, the running stripe, the words said aloud, nothing to press", () => {
  const src = readFileSync(new URL("./Loading.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /nd4\//, "the archive's screen is still drawn");
  assert.match(src, /<RwScreen name="loading"/);
  assert.match(src, /<NameCard bare line=\{null\}>\s*<div className="rw-run/, "no stripe, or «share» before the person is in");
  assert.match(src, /role="status" data-testid="loading">\{say\("app\.loading\.street"\)\}/, "the words are not said");
  assert.match(readFileSync(new URL("./Splash.tsx", import.meta.url), "utf8"), /<p className=[^\n]*>\{brand\.name\}<\/p>/, "the brand's own name, not the archive's");
});

test("screen 15 update: the redesign's card, every press live, no archive screen or text", () => {
  const src = readFileSync(new URL("./Update.tsx", import.meta.url), "utf8");
  for (const t of ["update-close", "update-later", "update-go", "update-line"]) assert.match(src, new RegExp(`(?:data-testid|backTestid)="${t}"`), `update: ${t}`);
  assert.match(src, /<h1 id="update-title"/, "update: the dialog's title");
  const body = src.split("\n").filter((l) => !l.startsWith("//")).join("\n");
  assert.doesNotMatch(body, /<script|A new sosed|v 1\.1|>Later<|>Update<|9:41/, "update: archive text left");
  assert.doesNotMatch(body, /nd4\/|className="[^"]*\b(?:k|nd)-/, "the archive's screen is still drawn");
  assert.match(src, /role="dialog" aria-modal="true" aria-labelledby="update-title"/);
  assert.match(src, /onClick=\{\(\) => location\.reload\(\)\} data-testid="update-go"/);
});

test("the shared drawing rule: laptop from --bp-desktop, tablet from 600", () => {
  const d = readFileSync(new URL("../nd4/drawing.ts", import.meta.url), "utf8");
  assert.match(d, /export const TABLET_FROM = 600;/);
  assert.match(d, /return desk \? "laptop" : tab \? "tablet" : "phone";/);
});
