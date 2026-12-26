// w2_locked (sosed Dusk, mobile_390_w2_locked): after five minutes without input the page is this and nothing else
// (web screens/Locked.tsx; no name, no count, no mark of anything). The core refuses every signed call until the PIN's
// proof opens it (Client.unlock → POST /vault/share); the node counts the attempts, so a refusal says what it says
// at start-up. Opened, the page goes on where it was. Rules: depth/core/pin_gate.ts.
// The same testids as the web's: lock-pin, locked-timer, error; the PIN's own pad, the sixth digit asks (no lock-go).
import { useEffect, useRef, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { canOpen, clockText, pinRefusal, secondsLeft, untilOf } from "@sdk/pin_gate.ts";
import { PIN_LENGTH, pinDigits } from "@sdk/register.ts";
import { HeldKey } from "@sdk/transfer.ts";
import { failedLine, say } from "../i18n";
import { idleMs } from "../vault";
import { Card, Form, Halves, Keys, PinDots, RwScreen, Stack } from "../rw";
import { useMinWidth } from "../shell/useMinWidth";
import { pressed as padPressed } from "./pin-flow";
import { pinLine } from "./pin-line";
import { NameCard } from "./Splash";

export function Locked({ client, onUnlocked }: { client: Client; onUnlocked: () => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  // "Too soon" also says in how many seconds; that end is the only one this screen knows.
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // SCREENS_spec §8: each refusal vibrates and shakes the dots for a moment, as Unlock does
  const [refusals, setRefusals] = useState(0);
  const [shake, setShake] = useState(false);
  useEffect(() => {
    if (!refusals) return;
    setShake(true);
    try { navigator.vibrate?.(30); } catch { /* no vibration */ }
    // the shake runs .4 s (tokens/rw.css .rw-pin[data-bad]); the mark comes off after it, so the next refusal shakes again
    const t = setTimeout(() => setShake(false), 1500);
    return () => clearTimeout(t);
  }, [refusals]);
  const input = useRef<HTMLInputElement | null>(null);
  const wide = useMinWidth("--bp-tablet");
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 0); return () => clearTimeout(t); }, []);
  // the sixth digit asks, as on the PIN screen (sheet locked: the pad, no «enter»)
  useEffect(() => { if (pin.length === PIN_LENGTH && !busy) void open(); }, [pin]);
  useEffect(() => {
    if (until === null) return;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) setUntil(null);
    }, 1000);
    return () => clearInterval(t);
  }, [until]);

  async function open() {
    if (!canOpen(pin, busy)) { input.current?.focus(); return; }
    setBusy(true);
    setRefused(null);
    setUntil(null);
    const typed = pin;
    // The PIN leaves the screen with its proof.
    setPin("");
    try {
      const r = await client.unlock(typed, { hold: HeldKey.hold });
      if (r.ok) return onUnlocked();
      const error = (r.answer.body as { error?: { code?: string; attempts_left?: number } } | null)?.error;
      const refusal = pinRefusal({ code: error?.code, status: r.answer.status, attemptsLeft: error?.attempts_left, retryAfter: r.answer.retryAfter });
      if (refusal.kind === "wait") {
        const end = untilOf(Date.now(), refusal.seconds);
        if (end !== null) { setNow(Date.now()); setUntil(end); }
      }
      setRefused(pinLine(refusal, `${r.answer.status}`));
      setRefusals((n) => n + 1);
    } catch (e) {
      setRefused(failedLine(e));
    }
    setBusy(false);
    input.current?.focus();
  }

  // «Locked after N min away» (N is this build's own idle time, vault.ts idleMs); a refusal says itself in the accent
  const text = refused ?? say("app.locked.away", { n: Math.max(1, Math.round(idleMs() / 60_000)) });
  // T-090: the layout of Unlock.tsx (on a phone the PIN stands in the door of the name card, from 820 the card stands aside); no
  // paper-code key here: the person is seated, a way past the PIN is not this screen's (the pad leaves its place empty)
  const line = <p className={refused !== null ? "rw-entry-warn" : "rw-sub rw-entry-tag"} role={refused !== null ? "alert" : undefined} data-testid={refused !== null ? "error" : "locked-line"}>{text}</p>;
  const dots = (
    <PinDots value={pin} length={PIN_LENGTH} bad={shake}>
      <input type="password" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" aria-label={say("web.ui.pinName")} value={pin} onChange={(e) => setPin(pinDigits(e.target.value))}
        ref={input} disabled={busy} aria-invalid={refused !== null} data-testid="lock-pin" />
    </PinDots>
  );
  const under = <>
    {until !== null && <p className="rw-h1 rw-entry-mid" role="timer" data-testid="locked-timer">{clockText(secondsLeft(until, now))}</p>}
    {busy && <p className="rw-sub rw-entry-mid" role="status" data-testid="locked-busy">{say("web.unlock.asking")}</p>}
  </>;
  return (
    <RwScreen name="locked" title={say("app.unlock.title")} aside={null} className="rw-entry">
      <Halves>
        {wide ? <NameCard at="side" /> : <NameCard at="door" line={<><h1 className="sr-only">{say("app.unlock.title")}</h1>{line}</>}>{dots}{under}</NameCard>}
        <Form className="rw-entry-form rw-entry-low">
          {wide && <Stack gap={8}><h1 className="rw-h1">{say("app.unlock.title")}</h1>{line}</Stack>}
          {wide && <Card className="rw-entry-pin">{dots}{under}</Card>}
          <Keys onKey={(k) => setPin(padPressed(pin, k))} off={busy} />
          {wide && <p className="rw-sub rw-entry-lines rw-entry-mid" data-testid="unlock-keyboard">{say("app.unlock.keyboard")}</p>}
        </Form>
      </Halves>
    </RwScreen>
  );
}
