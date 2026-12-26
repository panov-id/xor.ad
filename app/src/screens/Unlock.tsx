// w2_unlock (sosed Dusk, mobile_390_w2_unlock): a device that remembers an identity asks the PIN (web
// screens/Unlock.tsx, its rules are the SDK's: depth/core/pin_gate.ts, unlock.ts). The PIN goes to the node, which
// counts the misses and says how many are left; the refusal is the coral box. Ten misses close entry, and the way
// out of that, and of a seal that does not open, is the paper code.
// The same testids as the web's: unlock-pin, unlock-restore, forget, error. New design (NEWDESIGN_PLAN §7 step 5; sheets
// unlock, unlock-error, forget-confirm): the PIN's own pad, the sixth digit asks the node by itself; «forget» opens a
// screen of its own with the price and two buttons (forget-cancel, forget-sure), never a second tap on the same spot.
// The sheet greets by name ("Welcome back, Alex"); the record keeps none (the web's Locked draws no name either:
// nothing of the person on a screen before the PIN), so the greeting is the words alone.
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import type { Record_ } from "@sdk/enroll.ts";
import { canOpen, pinRefusal } from "@sdk/pin_gate.ts";
import { PIN_LENGTH, pinDigits } from "@sdk/register.ts";
import { brand } from "@brand";
import { say } from "../i18n";
import { ConfirmDanger } from "../rw/confirm";
import { Card, Form, Halves, Ico, Key, Keys, Line, PinDots, Round, RwScreen, Stack, Top } from "../rw";
import { NdIcon } from "../shell/NdIcon";
import { useMinWidth } from "../shell/useMinWidth";
import { forget, unlockAfterReload } from "../vault";
import { pressed as padPressed } from "./pin-flow";
import { pinLine } from "./pin-line";
import { NameCard } from "./Splash";

export function Unlock({ record, onDone, onForget, onRestore }: {
  record: Record_; onDone: (client: Client, wrapSame: boolean) => void; onForget: () => void; onRestore: () => void;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Entry closed until the paper code: the node refuses every PIN, so the button says so by not going.
  const [closed, setClosed] = useState(false);
  const [sure, setSure] = useState(false);
  // the misses seen on this screen (the dots ring and shake on each) and the attempts the node says are left
  const [refusals, setRefusals] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const forgetting = useRef(false);   // «wipe it» runs once, however fast the taps
  const input = useRef<HTMLInputElement | null>(null);
  const wide = useMinWidth("--bp-tablet");
  // The screen's own focus goes to the title (Screen), at the start and when a refusal renames it; the PIN takes it after that.
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 0); return () => clearTimeout(t); }, [refusals, wide]);
  // the sixth digit asks the node, as the sheet has no «enter» button
  // SCREENS_spec §8: a refusal buzzes once
  useEffect(() => { if (refusals) try { navigator.vibrate?.(30); } catch { /* no vibration */ } }, [refusals]);
  useEffect(() => { if (pin.length === PIN_LENGTH && !busy && !closed) void unlock(); }, [pin]);

  async function unlock() {
    if (!canOpen(pin, busy, closed)) { input.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const r = await unlockAfterReload(record, pin);
      if (r.ok) { setPin(""); return onDone(r.opened.client, r.opened.wrapSame); }
      const refusal = pinRefusal({ code: r.code, attemptsLeft: r.attemptsLeft, retryAfter: r.retryAfter });
      setClosed(refusal.kind === "locked");
      setRefusals((n) => n + 1);
      if (refusal.kind === "mismatch" && refusal.left !== undefined) setLeft(refusal.left);
      setError(refusal.kind === "mismatch" && refusal.left !== undefined ? say("app.unlock.wrong", { n: refusal.left }) : pinLine(refusal, say("web.vault.pinWrong")));
    } catch {
      // The node gave its share and the seal on the disk did not open with it (WebCrypto's error has no words):
      // only the paper code gets back, as the web says.
      setError(say("pin.locked"));
      setRefusals((n) => n + 1);
    }
    setPin("");
    setBusy(false);
    input.current?.focus();
  }

  if (sure) return <ForgetConfirm onCancel={() => setSure(false)} onForget={async () => { if (forgetting.current) return; forgetting.current = true; try { await forget(); onForget(); } finally { forgetting.current = false; } }} />;

  // T-090 (docs/design/canvas/redesign/src/entry.html unlock, unlock-error): on a phone the PIN stands in the door of the name card with the
  // pad under it; from 820 the card stands aside and the form greets. «⋯» leads to forget, «Forgot it?» comes after the third miss.
  const off = busy || closed;
  const line = (
    <p className={error ? "rw-entry-warn" : "rw-sub rw-entry-tag"} data-testid="unlock-line">{error ? <span role="alert" data-testid="error">{error}</span> : say("app.unlock.enter")}</p>
  );
  const more = <Round icon="more" label={say("app.unlock.more")} onClick={() => setSure(true)} data-testid="forget" />;
  const dots = (
    <PinDots value={pin} length={PIN_LENGTH} bad={!!error}>
      <input type="password" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" aria-label={say("web.ui.pinName")} value={pin} onChange={(e) => setPin(pinDigits(e.target.value))}
        ref={input} disabled={off} aria-invalid={error ? true : undefined} data-testid="unlock-pin" />
    </PinDots>
  );
  // the last five tries as dots, the spent ones hollow; then the wait and the two ways out
  const under = <>
    {left !== null && left <= 5 && <span className="rw-entry-tries" aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <i key={i} data-on={i <= left ? "" : undefined} />)}</span>}
    {busy && <p className="rw-sub" role="status" data-testid="unlock-busy">{say("web.unlock.asking")}</p>}
    {refusals >= 3 && <p className="rw-sub rw-entry-more" data-testid="unlock-forgot">{say("app.unlock.forgot")} <button type="button" className="rw-link" onClick={onRestore}>{say("app.unlock.use_paper")}</button></p>}
    {(closed || refusals >= 5) && <p className="rw-sub rw-entry-more"><button type="button" className="rw-link" onClick={() => setSure(true)} data-testid="not-you">{say("app.unlock.not_you")}</button></p>}
  </>;
  const pad = (
    <Keys onKey={(k) => setPin(padPressed(pin, k))} off={off} first={(
      <Key label={say("app.unlock.paper")} onClick={onRestore} testid="unlock-restore"><span className="rw-entry-paper"><Ico name="doc" size={22} /><small>{say("app.unlock.paper")}</small></span></Key>
    )} />
  );
  return (
    <RwScreen name={error ? "unlock-error" : "unlock"} title={say("app.unlock.title")} aside={null} className="rw-entry">
      <Halves>
        {wide ? <NameCard at="side" /> : <NameCard at="door" corner={more} line={<><h1 className="sr-only">{say("app.unlock.title")}</h1>{line}</>}>{dots}{under}</NameCard>}
        <Form className="rw-entry-form rw-entry-low">
          {wide && <Line><Stack gap={8} className="rw-grow"><h1 className="rw-h1">{say("app.unlock.title")}</h1>{line}</Stack>{more}</Line>}
          {wide && <Card className="rw-entry-pin">{dots}{under}</Card>}
          {pad}
          {wide && <p className="rw-sub rw-entry-lines rw-entry-mid">{say("app.unlock.keyboard")}</p>}
        </Form>
      </Halves>
    </RwScreen>
  );
}

/** forget-confirm (SCREENS_spec §9, the one layout of every confirmation, rw/confirm.tsx): back, the device's mark, two lines of title, two of
 *  what it means, the quiet price, «Cancel» and «Forget» outlined with the bin: a dangerous act is never filled. The identity on the
 *  node is not touched. */
function ForgetConfirm({ onCancel, onForget }: { onCancel: () => void; onForget: () => void }) {
  return (
    <RwScreen name="forget-confirm" title={say("app.forget.title_1", { name: brand.name })} aside={null} className="rw-entry">
      <Top onBack={onCancel} backLabel={say("app.reg.back")} />
      <ConfirmDanger id="forget-body" mark={<NdIcon name="device" />}
        title={<>{say("app.forget.title_1", { name: brand.name })}<br />{say("app.forget.title_2")}</>}
        lead={<>{say("app.forget.sub_1", { name: brand.name })}<br />{say("app.forget.sub_2")}</>}
        price={<>{say("app.forget.price_1")}<br />{say("app.forget.price_2")}</>}
        cancelId="forget-cancel" cancelText={say("app.forget.cancel")} onCancel={onCancel}
        okId="forget-sure" okText={say("app.forget.sure")} okMark={<NdIcon name="trash" />} onOk={onForget} />
    </RwScreen>
  );
}
