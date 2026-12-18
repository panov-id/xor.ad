// w2_departure-start, -code, -claimed, -done (sosed Dusk): the device the identity leaves (web
// screens/Departure.tsx, depth/ink move.ts MoveOut). What cannot be undone first, the PIN, then nine
// characters to type elsewhere with the time they live; once somebody typed them, who asked and the
// four check characters, and only "Yes, it's me" moves anything. Keys and routes: depth/core/
// transfer_move.ts; the screen's rules: depth/core/move_flow.ts (the same as the web's and the terminal's).
// The same testids as the web's: move-pin, move-go, move-code, move-label, move-check, move-yes, move-no,
// move-stop, move-ending, move-done, move-exit, error.
import { type FormEvent, useContext, useEffect, useId, useRef, useState } from "react";
import type { Answer, Client } from "@sdk/client.ts";
import { departureAsking, departureStep, endingOf, initialOf, secondsLeft, seenWords } from "@sdk/move_flow.ts";
import { canOpen, pinRefusal } from "@sdk/pin_gate.ts";
import { pinDigits, PIN_LENGTH } from "@sdk/register.ts";
import { Departure as Leaving, type MoveState } from "@sdk/transfer_move.ts";
import { failedLine, label, say } from "../i18n";
import { Icon } from "../shell/Icon";
import { check, close, flag, stopSquare } from "../shell/icons";
import { Screen } from "../shell/Screen";
import { Rail } from "../shell/TabBar";
import { useDrawing } from "../nd4/drawing";
import { MeMovedScreen } from "../nd4/screens/me-moved.gen";
import { MoveHeadScreen } from "../nd4/screens/move-head.gen";
import { MoveRowScreen } from "../nd4/screens/move-row.gen";
import { MoveDigitScreen } from "../nd4/screens/move-digit.gen";
import { MeMovedScreenLaptop } from "../nd4/screens/me-moved-laptop.gen";
import { MeMovedScreenTablet } from "../nd4/screens/me-moved-tablet.gen";
import { InPane } from "./me/parts";
import { PinPad } from "./register-parts";
import { pressed as padPressed } from "./pin-flow";
import { NdIcon } from "../shell/NdIcon";
import { MOVE_POLL_MS, MoveBar, MoveSheet, Shown, useEvery } from "./move-parts";
import { pinLine } from "./pin-line";
import { Cells } from "./register-parts";

const refusalOf = (a: Answer) => {
  const error = (a.body as { error?: { code?: string; attempts_left?: number } } | null)?.error;
  return pinLine(pinRefusal({ code: error?.code, status: a.status, attemptsLeft: error?.attempts_left, retryAfter: a.retryAfter ?? undefined }),
    say("app.move.refused", { status: a.status }));
};

// docs/newdesign4 screen 141 `departure-done`: the move is over; the archive's markup as is (nd4/screens/me-moved*.gen.tsx, made by
// scripts/design/nd4-extract.py), the app gives the words and the way to the start. No rail, Me gone, at every width.
export function DepartureDone({ onGone }: { onGone: () => void }) {
  const wide = useDrawing();
  const Screen = wide === "laptop" ? MeMovedScreenLaptop : wide === "tablet" ? MeMovedScreenTablet : MeMovedScreen;
  return (
    <main className="k-screen nd-screen" data-screen="departure" data-width={wide} data-state="approved">
      <Screen title={say("app.move.done_title")} line={say("app.move.done_body")} okText={say("app.move.to_start")} onOk={onGone} />
    </main>
  );
}

// desktop_1440 6-me departure-1..3: in Me's right pane (no second rail); once approved, Me hands the whole screen to
// DepartureDone (onApproved), as the sheet drops Me and the rail.
export function Departure({ client, onBack, onGone, onApproved }: { client: Client; onBack: () => void; onGone: () => void; onApproved?: () => void }) {
  const pane = useContext(InPane);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<Leaving | null>(null);
  const [state, setState] = useState<MoveState>("waiting");
  const [left, setLeft] = useState(0);
  const input = useRef<HTMLInputElement | null>(null);
  const padded = useRef(false);
  const field = useId();
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 0); return () => clearTimeout(t); }, []);

  useEvery(MOVE_POLL_MS, () => out?.state().then((next) => {
    const step = departureStep(next);
    if (step.kill) void out.reject().catch(() => undefined);
    setState(next);
  }).catch((e: Error) => setError(failedLine(e))), !!out && departureAsking(state) && !busy);

  useEffect(() => {
    if (!out || state !== "waiting") return;
    const end = Date.now() + out.expiresIn * 1000;
    const tick = () => setLeft(secondsLeft(end, Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [out, state]);

  async function open() {
    if (!canOpen(pin, busy)) { input.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const opened = await Leaving.open(client, await client.pinProof(pin));
      // The proof is made; the PIN has no further use here (depth/ink move.ts, review panel 2026-09-26 F23).
      setPin("");
      if (opened instanceof Leaving) return setOut(opened);
      setError(refusalOf(opened));
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  async function decide(yes: boolean) {
    if (!out) return;
    setBusy(true);
    setError(null);
    try {
      if (yes) {
        const answer = await out.approve();
        // Refused — decided or run out while the person read — the node says which on the next ask.
        if (answer.status !== 200) return setError(say("app.move.refused", { status: answer.status }));
        setState("approved");
      } else {
        await out.reject();
        setState("rejected");
      }
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  // departure-1 in the pane: the pad, no button; the sixth digit asks for the code by itself (as unlock.svg)
  useEffect(() => { if ((pane || padded.current) && !out && canOpen(pin, busy)) void open(); }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state === "approved") onApproved?.(); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const ending = endingOf(state);
  const errorBox = error && <div data-testid="error"><p className="k-note k-error" role="alert"><Icon d={flag} /><span>{error}</span></p></div>;
  const bar = <MoveBar title={say("app.move.out_title")} onBack={state === "approved" ? undefined : onBack} />;
  const view = (() => {
    if (ending) {
      return (
        <MoveSheet foot={<button type="button" className="cta cta-quiet" onClick={onBack} data-testid="move-back-end"><span>{say("common.back")}</span></button>}>
          <p className="k-note" data-testid="move-ending">{say(ending)}</p>
          {errorBox}
        </MoveSheet>
      );
    }
    if (!out) {
      return (
        <form className="k-form" onSubmit={(e: FormEvent) => { e.preventDefault(); void open(); }}>
          <MoveSheet>
            {/* screen 138 departure-1 (archive markup): the head, then what the move does — talks come along, keys stay, this device forgets */}
            <MoveHeadScreen title={say("app.move.head")} line={say("app.move.head_line")} />
            <div className="k-stack" style={{ gap: 8 }} data-testid="move-what">
              <MoveRowScreen testid="move-row-talks" icon={<NdIcon name="talks" />} name={say("app.move.what_talks")} value={say("app.move.row_talks")} />
              <MoveRowScreen testid="move-row-keys" icon={<NdIcon name="key" />} name={say("app.move.row_keys_name")} value={say("app.move.row_keys")} />
              <MoveRowScreen testid="move-row-stays" icon={<NdIcon name="hide" />} name={say("app.move.row_stays_name")} value={say("app.move.row_stays")} />
              <MoveRowScreen testid="move-row-device" icon={<NdIcon name="device" />} name={say("app.move.row_device_name")} value={say("app.move.row_device")} />
            </div>
            {/* What cannot be undone is said on the screen, before the PIN (§8.2). */}
            <div className="k-note k-error" data-testid="move-price">
              <Icon d={flag} />
              <div><p className="k-row-name">{say("app.move.undone_title")}</p><p>{say("app.move.undone_body")}</p></div>
            </div>
            <div className="nd-move-pin">
            <div className="reg-field k-pin">
              <label htmlFor={field}>{say(pane ? "app.move.current_pin" : "app.move.pin_start")}</label>
              <Cells id={field} text={say("web.ui.pinName")} value={pin} size={PIN_LENGTH} secret onChange={(v) => setPin(pinDigits(v))}
                onPaste={(e) => { e.preventDefault(); setPin(pinDigits(e.clipboardData.getData("text"))); }} inputRef={(n) => { input.current = n; }} testid="move-pin" />
            </div>
            {errorBox}
            {/* sheet 138 at 390 and 820: the pad and «Enter your PIN to start», no visible button (the sixth pad digit asks by itself); the button stays for the keyboard and scripts */}
            {!pane && <button type="submit" className="k-sr" aria-disabled={!canOpen(pin, busy) || undefined} aria-busy={busy || undefined} data-testid="move-go">{say("app.move.get_code")}</button>}
            <PinPad onKey={(k) => { padded.current = true; setPin((p) => padPressed(p, k)); }} disabled={busy} />
            </div>
          </MoveSheet>
        </form>
      );
    }
    if (state === "claimed" && out.claimant) {
      const seen = seenWords(out.seenAt, Date.now());
      return (
        <MoveSheet foot={
          // departure-3.svg in the pane: a round ✕ and a wide ✓ in one row
          pane ? (
            <div className="k-row">
              <button type="button" className="k-icon-btn" aria-label={say("app.move.no")} aria-disabled={busy || undefined} onClick={() => void decide(false)} data-testid="move-no"><Icon d={close} /></button>
              <button type="button" className="cta cta-primary" style={{ flex: 1 }} aria-disabled={busy || undefined} onClick={() => void decide(true)} data-testid="move-yes"><Icon d={check} /><span>{say("app.move.yes")}</span></button>
            </div>
          ) : (
            <div className="k-row" style={{ gap: 10 }}>
              <button type="button" className="cta cta-quiet" style={{ flex: 1 }} aria-disabled={busy || undefined} onClick={() => void decide(false)} data-testid="move-no"><Icon d={close} /><span>{say("app.move.no")}</span></button>
              <button type="button" className="cta cta-primary" style={{ flex: 1 }} aria-disabled={busy || undefined} onClick={() => void decide(true)} data-testid="move-yes"><Icon d={check} /><span>{say("app.move.yes")}</span></button>
            </div>
          )
        }>
          {/* screen 140 departure-3 (archive markup): «Same signs there?», the four signs as tall cells, «Different · Same» */}
          <MoveHeadScreen title={say("app.move.asks")} line={say("app.move.asks_sub")} />
          <div className="k-row">
            <span className="k-ava k-ava-big" aria-hidden="true">{initialOf(out.claimant.label)}</span>
            <div><p className="k-row-name" data-testid="move-label">{out.claimant.label}</p><p className="k-meta">{say(seen.key, seen.values)}</p></div>
          </div>
          <div className="k-row" style={{ gap: 10, justifyContent: "center" }} role="group" aria-label={say("app.move.asks_sub")} data-testid="move-check">
            {[...out.check].map((c, i) => <MoveDigitScreen key={i} sign={c} />)}
          </div>
          {errorBox}
        </MoveSheet>
      );
    }
    const minutes = Math.floor(left / 60), seconds = left % 60;
    // The arc is the part of the two minutes already gone (the sheet: a short arc at 1:52 left).
    const share = out.expiresIn > 0 ? 1 - left / out.expiresIn : 0;
    return (
      <MoveSheet foot={<button type="button" className="cta cta-quiet" aria-disabled={busy || undefined} onClick={() => void decide(false)} data-testid="move-stop"><Icon d={stopSquare} /><span>{say("app.move.stop")}</span></button>}>
        {/* departure-2.svg in the pane: the device and the words on top, the code's three groups in a row, the ring below */}
        {pane ? (
          <div className="k-row"><NdIcon name="device" /><div><h1 className="k-row-name">{say("app.move.type_there")}</h1>
            <p className="k-meta" data-testid="move-life">{say("app.move.lives", { m: minutes, s: seconds })}</p></div></div>
        ) : <h1 className="k-title k-title-big">{say("app.move.type_there")}</h1>}
        {pane ? <Shown chars={out.groups} columns={3} testid="move-code" /> : <Shown chars={[...out.groups.join("")]} columns={3} testid="move-code" />}
        <div className={pane ? "k-row k-mid" : "k-row"} style={pane ? { marginTop: "auto" } : undefined}>
          <span className="k-ring" style={{ ["--left" as string]: share }} aria-hidden="true">
            <span>{Math.ceil(left / 60)}</span>
          </span>
          {!pane && <p data-testid="move-life">{say("app.move.lives", { m: minutes, s: seconds })}</p>}
        </div>
        {errorBox}
      </MoveSheet>
    );
  })();
  if (state === "approved") return pane ? null : <DepartureDone onGone={onGone} />;
  return (
    <Screen name="departure" title={label("app.move.out_title")} className="k-screen" data-state={out ? state : "start"}>
      <div className="k-col">
      {bar}
      {view}
      {!pane && <Rail active="me" />}
      </div>
    </Screen>
  );
}
