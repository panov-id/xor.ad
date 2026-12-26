// The device the identity arrives at (web screens/Arrival.tsx and logic/useArrival.ts, depth/ink move.ts MoveIn). Nine characters from the
// old device, the four check characters to compare there while this one waits, and after «Same» a first PIN, which seals the identity on
// this device as a raise by the paper code does (depth/web-platform/arrive_keep.ts).
// The same testids as the web's: arrive-code, arrive-go, arrive-back, arrive-check, arrive-pin, arrive-keep, move-ending, error.
// T-090.11, the sheets arrival, arrival-check, arrival-approved: docs/design/canvas/redesign/src/move.html, rw-move.css; the name card
// beside the form is the entry's (entry-parts.tsx).
import { brand } from "@brand";
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { arrivalAsking, claimRefusal, deviceLabel, endingOf, MOVE_CODE_LENGTH, newPinReady, typedCode } from "@sdk/move_flow.ts";
import { pinDigits, PIN_LENGTH } from "@sdk/register.ts";
import type { MoveState } from "@sdk/transfer_move.ts";
import { failedLine, label, say } from "../i18n";
import { Button, Card, Fill, Foot, Ico, Key, Keys, List, Orb, PinDots, Row, Stack } from "../rw";
import { type Arriving, claimArrival, keepArrived } from "../vault";
import { Entry, EntryTop, Title } from "./entry-parts";
import { Bad } from "./me/look";
import { Devices, MOVE_POLL_MS, Signs, useEvery } from "./move-parts";
import { pressed as padPressed } from "./pin-flow";

// What was typed, as the cells show it: the code's own characters, upper case, nine at most.
const codeChars = (typed: string): string => typed.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, MOVE_CODE_LENGTH);
/** the code is typed and shown by three */
const PER = 3;

export function Arrival({ onDone, onBack }: { onDone: (client: Client) => void; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [into, setInto] = useState<Arriving | null>(null);
  const [state, setState] = useState<MoveState>("claimed");
  const codeInput = useRef<HTMLInputElement | null>(null);
  const pinInput = useRef<HTMLInputElement | null>(null);
  const { clean, complete } = typedCode(code);

  useEffect(() => { const t = setTimeout(() => codeInput.current?.focus({ preventScroll: true }), 0); return () => clearTimeout(t); }, []);
  useEffect(() => { if (state === "approved") { const t = setTimeout(() => pinInput.current?.focus({ preventScroll: true }), 0); return () => clearTimeout(t); } }, [state]);

  useEvery(MOVE_POLL_MS, () => into?.arrival.state().then(setState).catch((e: Error) => setError(failedLine(e))), !!into && arrivalAsking(state));

  async function claim() {
    if (!complete || busy) { codeInput.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const claimed = await claimArrival(clean, deviceLabel(navigator.userAgent, say("web.transfer.browser")));
      if ("arrival" in claimed) return setInto(claimed);
      const refusal = claimRefusal(claimed);
      setError(refusal ? say(refusal.key, refusal.values) : say("app.move.refused", { status: claimed.status }));
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  async function keep() {
    if (!into || !newPinReady(pin, again) || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { client } = await keepArrived(into, pin);
      onDone(client);
    } catch (e) {
      setError(failedLine(e));
      setBusy(false);
    }
  }

  // the ninth character sends the code by itself (once); after a refusal «Next» sends the same code again
  useEffect(() => { if (!into && complete) void claim(); }, [clean]); // eslint-disable-line react-hooks/exhaustive-deps

  // the repeat typed and matching keeps the PIN by itself (once); after a failure «Done» tries again
  useEffect(() => { if (state === "approved" && newPinReady(pin, again)) void keep(); }, [state, pin, again]);

  const title = say("app.move.in_title", { name: brand.name });
  const errorBox = <Bad error={error} />;
  const top = (now: number, back = true) => (
    <EntryTop onBack={back ? onBack : undefined} backTestid="arrive-back" now={now} of={3} label={say("web.register.step", { n: now, m: 3 })} testid="steps" />
  );
  const devices = (other: string, own: string) => (
    <Devices here="right" left={{ name: say("rw.move.other_device"), text: other }} right={{ name: say("app.move.row_device_name"), text: own }} />
  );

  // the code: three cards of three signs over one real field, so the device's own keyboard, a paste and a reader work
  if (!into) {
    const typed = codeChars(code), now = Math.min(Math.floor(typed.length / PER), MOVE_CODE_LENGTH / PER - 1);
    return (
      <Entry name="arrival" title={title} step="code" data-state="code">
        {top(1)}
        <Fill mid className="rw-move-form" data-airy="">
          {devices(say("rw.move.shows_code"), say("rw.move.type_code"))}
          <Title note={say("app.move.code_sub")}>{say("app.move.code_title", { name: brand.name })}</Title>
          <div className="rw-move-cells" data-bad={error !== null ? "" : undefined}>
            {Array.from({ length: MOVE_CODE_LENGTH / PER }, (_, g) => (
              <span key={g} className="rw-move-cell" aria-hidden="true" data-on={g === now ? "" : undefined}>{typed.slice(g * PER, (g + 1) * PER)}{g === now && !busy && <i className="rw-caret" />}</span>
            ))}
            <input type="text" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={label("move.code")} value={typed} onChange={(e) => setCode(codeChars(e.target.value))}
              onPaste={(e) => { e.preventDefault(); setCode(codeChars(e.clipboardData.getData("text"))); }} ref={codeInput} readOnly={busy} aria-invalid={error !== null || undefined} data-testid="arrive-code" />
          </div>
          {busy && <p className="rw-sub rw-move-mid" role="status">{label("move.deriving")}</p>}
          {errorBox}
          <List><Row icon="move" title={say("app.move.code_where")} note={say("app.move.code_quiet")} /></List>
        </Fill>
        <Foot><Button wait={busy} off={!complete} onClick={() => void claim()} data-testid="arrive-go">{say("app.move.next")}<Ico name="chev" size={20} /></Button></Foot>
      </Entry>
    );
  }

  const ending = endingOf(state);
  if (ending) {
    return (
      <Entry name="arrival" title={title} step="ending" data-state={state}>
        <EntryTop onBack={onBack} backTestid="move-back" />
        <Fill mid className="rw-move-form">
          <Card className="rw-center rw-move-over"><Orb icon="move" /><h1 className="rw-h2" data-testid="move-ending">{say(ending)}</h1>{errorBox}</Card>
        </Fill>
        <Foot><Button kind="soft" onClick={onBack} data-testid="arrive-back">{say("app.reg.back")}</Button></Foot>
      </Entry>
    );
  }

  // the check: the four signs of the node, the same as on the other device; «Same» is pressed there
  if (state !== "approved") {
    return (
      <Entry name="arrival" title={title} step="check" data-state={state}>
        {top(2)}
        <Fill mid className="rw-move-form">
          {devices(say("rw.move.press_same", { yes: say("app.move.yes") }), say("rw.move.signs"))}
          <Title note={say("app.move.check_sub")}>{say("app.move.check_title")}</Title>
          <Signs four chars={[...into.arrival.check]} label={say("rw.move.signs")} testid="arrive-check" signTestid="arrive-check-sign" />
          <div className="rw-move-wait" role="status"><p className="rw-h3">{say("app.move.waiting")}</p><span className="rw-run" aria-hidden="true" /></div>
          {errorBox}
          <List><Row icon="eye" title={say("app.move.check_tile")} note={say("app.move.check_quiet")} /></List>
        </Fill>
        <p className="rw-sub rw-move-mid rw-move-lines">{say("app.move.check_mismatch")}</p>
        <Foot><Button kind="danger" icon="close" onClick={onBack} data-testid="arrive-cancel">{say("app.move.cancel")}</Button></Foot>
      </Entry>
    );
  }

  // the new PIN, then its repeat over the same six places: one field, so the keyboard stays up
  const second = pin.length === PIN_LENGTH;   // the row now takes the repeat
  const value = second ? again : pin;
  const set = second ? (v: string) => setAgain(v) : (v: string) => setPin(v);
  const differ = second && again.length === PIN_LENGTH && pin !== again;
  return (
    <Entry name="arrival" title={title} step="pin" data-state="approved">
      {top(3, false)}
      <Fill mid className="rw-move-form">
        <Title note={say("app.move.pin_sub").replace("\n", " ")}>{say("app.move.pin_title")}</Title>
        <List><Row icon="move" title={say("app.move.pin_tile", { name: brand.name })} note={say("app.move.pin_quiet")} /></List>
        <Stack gap={16} center className="rw-move-new">
          <p className="rw-h3" aria-live="polite">{say(second ? "app.move.repeat_pin" : "app.move.new_pin")}</p>
          <PinDots value={value} length={PIN_LENGTH} shown={shown} bad={differ}>
            <input type={shown ? "text" : "password"} inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" spellCheck={false} aria-label={say(second ? "app.move.repeat_pin" : "app.move.new_pin")} value={value}
              onChange={(e) => set(pinDigits(e.target.value))} ref={pinInput} disabled={busy} aria-invalid={differ || undefined} data-testid="arrive-pin" />
          </PinDots>
          {differ && <p className="rw-bad" role="alert" data-testid="pin-mismatch">{say("reg.pinMismatch")}</p>}
          {busy && <p className="rw-sub" role="status">{label("web.register.waiting")}</p>}
          {errorBox}
        </Stack>
        <Keys off={busy} onKey={(k) => { if (second && again === "" && k === "back") setPin((p) => p.slice(0, -1)); else set(padPressed(value, k)); }}
          first={<Key icon={shown ? "hide" : "eye"} label={say(shown ? "app.reg.hide" : "app.reg.show")} on={shown} onClick={() => setShown((x) => !x)} testid="pad-eye" />} />
      </Fill>
      <Foot><Button icon="check" wait={busy} off={!newPinReady(pin, again)} onClick={() => void keep()} data-testid="arrive-keep">{say("app.move.done")}</Button></Foot>
    </Entry>
  );
}
