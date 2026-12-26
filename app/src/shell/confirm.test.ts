// The confirmation screens (archive 8, 56, 92, 93, 123) are one body (rw/confirm.tsx); the three app files draw it with their own handlers.
// Source reading, as the app's other shell tests. The count: 5 archive screens in 3 app files (Unlock, Table, chat-menu).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

// the callers: file -> [how it draws the question, the testids that the crowd and the other tests press]; the table asks both of its
// questions through one element: a pass (92) in the plain look, giving up (93) in the danger look
const callers: Record<string, [RegExp, string[]]> = {
  "../screens/Unlock.tsx": [/<ConfirmDanger /, ["forget-cancel", "forget-sure"]],
  "../screens/tables/Table.tsx": [/const pass = what === "pass"[^\n]*\n\s*const Ask = pass \? ConfirmPlain : ConfirmDanger;[\s\S]*?<Ask /, ["sure-cancel", "sure-ok"]],
  "../screens/chat-menu.tsx": [/<ConfirmDanger /, ["menu-cancel", "-confirm"]],
};
test("confirm: Unlock (8), Table (92, 93) and the chat menu (56, 123) draw it and keep their testids", () => {
  const body = read("../rw/confirm.tsx");
  assert.match(body, /export const ConfirmDanger = \(p: Ask\) => <Confirm danger /, "the danger look is gone");
  assert.match(body, /export const ConfirmPlain = \(p: Ask\) => <Confirm danger=\{false\} /, "the plain look is gone");
  for (const slot of ["{p.mark}", "{p.title}", "{p.lead}", "{p.price}", "{p.cancelText}", "{p.okText}", "{p.okMark}","data-testid={p.cancelId}", "data-testid={p.okId}", "onClick={p.onCancel}", "onClick={p.onOk}"]) assert.ok(body.includes(slot), `rw/confirm.tsx: no ${slot}`);
  let n = 0;
  for (const [file, [drawn, ids]] of Object.entries(callers)) {
    const src = read(file);
    assert.match(src, drawn, `${file} lost its question, or its look`);
    assert.match(src, /import \{[^}]*\bConfirm(?:Danger|Plain)\b[^}]*\} from "[./]+\/rw\/confirm";/, `${file} does not draw the redesign's confirmation`);
    for (const id of ids) assert.ok(src.includes(id), `${file} lost ${id}`);
    n++;
  }
  assert.equal(n, 3);
});
