// The redesign's me-pin (T-090.10; newdesign4 134 change-pin): one PIN at a time — the current,
// the new, its repeat — the line and its second line say which, six dots over one field, the pad and the eye; the sixth digit
// of the repeat saves (no Save button). The web's ChangePin through the same call — the platform's changePinAndReseal
// (depth/web-platform/vault_keep.ts): the old PIN proved, the PIN changed, the vault sealed again under the new one, so the next
// reload opens with it. «Forgot it? Use your paper code» (owner 12.11b «Сделать путь») opens the paper-code restore (screen 10,
// Gate.tsx Restore) over Me: the device rises as a clean one — a new session and a vault sealed under the new PIN, the old
// session frozen by the node — because the old seal needs the forgotten PIN. Testids: pin-current, pin-next, pin-again (the
// field of the step), pin-step, pin-step-sub, pin-paper, pad-eye, error.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { pinRefusal } from "@sdk/pin_gate.ts";
import { pinDigits, PIN_LENGTH, pinsDiffer, pinsMatch } from "@sdk/register.ts";
import { failedLine, say } from "../../i18n";
import { Fill, Key, Keys, Orb, PinDots, Row, Stack, Top } from "../../rw";
import { changePinAndReseal } from "../../vault";
import { pinLine } from "../pin-line";
import { pressed } from "../pin-flow";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { refusedStatus } from "./parts";

type Which = "current" | "next" | "again";
const ROWS: Array<[Which, string, string, string]> = [
  ["current", "app.pin.current", "rw.me.pin_current", "pin-current"],
  ["next", "app.pin.next", "rw.me.pin_next", "pin-next"],
  ["again", "app.pin.again", "app.pin.again_sub", "pin-again"],
];

export function ChangePin({ client, onDone, onBack, onPaper }: { client: Client; onDone: () => void; onBack: () => void; onPaper?: () => void }) {
  const [v, setV] = useState<Record<Which, string>>({ current: "", next: "", again: "" });
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const ready = new RegExp(`^\\d{${PIN_LENGTH}}$`).test(v.current) && pinsMatch(v.next, v.again) && !busy;
  async function send() {
    if (!ready) return;
    setBusy(true);
    setRefused(null);
    try {
      const answer = await changePinAndReseal(client, v.current, v.next);
      if (answer.status === 200) return onDone();
      const error = answer.body?.error;
      setRefused(pinLine(pinRefusal({ code: error?.code, status: answer.status, attemptsLeft: error?.attempts_left, retryAfter: answer.retryAfter }), refusedStatus(answer.status)));
      setV({ current: "", next: v.next, again: v.again });
    } catch (e) {
      setRefused(failedLine(e));
    } finally {
      setBusy(false);
    }
  }
  const active: Which = v.current.length < PIN_LENGTH ? "current" : v.next.length < PIN_LENGTH ? "next" : "again";
  const [, titleKey, subKey, pinId] = ROWS.find(([which]) => which === active)!;
  const value = v[active];
  // change-pin.svg: no Save button, the sixth digit of the repeat saves; after a refused current PIN the new one and its
  // repeat stay, so the sixth digit of the retyped current PIN saves too (both are deps)
  useEffect(() => { if (ready) void send(); }, [v.current, v.again]);
  const set = (x: string) => setV((was) => ({ ...was, [active]: x }));
  const differ = pinsDiffer(v.next, v.again);
  const title = say("app.pin.title");
  return (
    <MeScreen name="change-pin" title={title} data-step={active}>
      <Top title={title} onBack={onBack} backTestid="change-pin-back"><MeHelp title={title} lines={[["lock", say("app.reg.pin_sub")], ["paper", say("app.reg.paper_sub")]]} /></Top>
      <Fill mid>
        <div className="rw-me-duo">
          <Stack gap={16} center>
            <Orb icon="lock" />
            <Stack gap={8} center aria-live="polite">
              <h2 className="rw-h1" data-testid="pin-step"><span data-testid="pin-label">{say(titleKey)}</span></h2>
              <p className="rw-lead" data-testid="pin-step-sub">{say(subKey)}</p>
            </Stack>
            {onPaper && active === "current" && <Row card icon="info" title={say("app.pin.paper")} go onClick={onPaper} data-testid="pin-paper" />}
          </Stack>
          <div className="rw-me-pad">
            <PinDots value={value} length={PIN_LENGTH} shown={shown} bad={differ || (!!refused && value === "")}>
              <input type={shown ? "text" : "password"} inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" spellCheck={false} aria-label={say(titleKey)} value={value}
                onChange={(e) => set(pinDigits(e.target.value))} disabled={busy} aria-invalid={(active === "again" && differ) || undefined} data-testid={pinId} />
            </PinDots>
            <Bad error={differ ? say("reg.pinMismatch") : refused} />
            <Keys onKey={(k) => { if (!busy) set(pressed(value, k)); }} off={busy}
              first={<Key label={say(shown ? "app.reg.hide" : "app.reg.show")} icon="eye" on={shown} onClick={() => setShown((x) => !x)} testid="pad-eye" />} />
          </div>
        </div>
      </Fill>
    </MeScreen>
  );
}
