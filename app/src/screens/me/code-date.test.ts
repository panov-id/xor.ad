// The date of the current paper code (screen 131, T-047): kept on the device in Record_.codeAt, set at the issue
// (registration, reissue), carried by a PIN change. Reads the sources. scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8");
const enroll = read("../../../../depth/core/enroll.ts");
const vault = read("../../vault.ts");
const keep = read("../../../../depth/web-platform/vault_keep.ts");

test("Record_ has an optional codeAt: number (old records open as before)", () => {
  const body = enroll.slice(enroll.indexOf("export interface Record_"), enroll.indexOf("\n}\n", enroll.indexOf("export interface Record_")));
  assert.match(body, /codeAt\?: number/);
});
test("registerIdentity stamps codeAt: Date.now() on the new record", () => {
  const from = enroll.indexOf("const record: Record_ = {");
  const body = enroll.slice(from, enroll.indexOf("};", from));
  assert.match(body, /codeAt: Date\.now\(\)/);
});
test("rememberWrappedLongKey stamps codeAt: Date.now() after a reissue", () => {
  const from = vault.indexOf("export async function rememberWrappedLongKey");
  const body = vault.slice(from);
  assert.match(body, /codeAt: Date\.now\(\)/);
});
test("a PIN change builds the resealed record from ...record, so codeAt stays", () => {
  const from = keep.indexOf("const resealed: Record_ = {");
  assert.ok(from > 0);
  assert.match(keep.slice(from, from + 80), /\.\.\.record/);
  assert.doesNotMatch(keep.slice(from, keep.indexOf("};", from)), /codeAt/);
});

test("131: the reissue tile shows the code's date from the record, blank only when there is none", () => {
  const h = read("./Hubs.tsx");
  assert.match(h, /readRecord/, "SecurityPage does not read the device's record");
  assert.match(h, /const codeDate = codeMadeText\(LANG, codeAt[^;]*\|\| blank;/, "the date is not codeMadeText(LANG, record?.codeAt) with the blank fallback");
  assert.match(h, /reissue: codeDate/, "the reissue value is not the code's date");
  assert.doesNotMatch(h, /reissue: blank/, "the reissue value is the bare blank");
  assert.doesNotMatch(h, /date is not kept/, "the comment still says the date is not kept");
});
