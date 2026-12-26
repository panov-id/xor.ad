// The device the identity leaves (web screens/Departure.tsx, depth/ink move.ts MoveOut). What cannot be undone first, the PIN, then nine
// characters to type elsewhere with the time they live; once somebody typed them, who asked and the four check characters, and only «Same»
// moves anything. Keys and routes: depth/core/transfer_move.ts; the screen's rules: depth/core/move_flow.ts (the same as the web's and the
// terminal's). The same testids as the web's: move-pin, move-go, move-code, move-label, move-check, move-yes, move-no, move-stop,
// move-ending, move-done, move-exit, error.
// T-090.11, the sheets departure, departure-code, departure-check, departure-done: docs/design/canvas/redesign/src/move.html, rw-move.css.
import { type CSSProperties, type FormEvent, type ReactNode, useContext, useEffect, useId, useRef, useState } from "react";
import type { Answer, Client } from "@sdk/client.ts";
import { departureAsking, departureStep, endingOf, initialOf, secondsLeft, seenWords } from "@sdk/move_flow.ts";
import { canOpen, pinRefusal } from "@sdk/pin_gate.ts";
import { pinDigits, PIN_LENGTH } from "@sdk/register.ts";
import { Departure as Leaving, type MoveState } from "@sdk/transfer_move.ts";
import { failedLine, label, say } from "../i18n";
import { Button, Card, Face, Fill, Foot, Ico, Keys, Line, nth, Orb, PinDots, RwScreen, Stack, Top } from "../rw";
import { Bad, MeHelp } from "./me/look";
import { MeSide } from "./me/MeList";
import { InPane } from "./me/parts";
import { Devices, MOVE_POLL_MS, Signs, useEvery } from "./move-parts";
import { pressed as padPressed } from "./pin-flow";
import { pinLine } from "./pin-line";

const refusalOf = (a: Answer) => {
  const error = (a.body as { error?: { code?: string; attempts_left?: number } } | null)?.error;
  return pinLine(pinRefusal({ code: error?.code, status: a.status, attemptsLeft: error?.attempts_left, retryAfter: a.retryAfter ?? undefined }),
    say("app.move.refused", { status: a.status }));
};
const thisDevice = () => say("app.move.row_device_name");

/** The move is over: no menu, «Me» is gone, at every width. The app shows it once the move is approved, the stand by itself (main.tsx). */
/** `bare`: the stand alone, its sheet (stand-departure-done) has the words with no card and no pair of devices. */
export function DepartureDone({ onGone, bare }: { onGone: () => void; bare?: boolean }) {
  return (
    <RwScreen name="departure" title={say("app.move.done_title")} aside={null} data-state="approved">
      <Top col onBack={onGone} backIcon="close" backTestid="move-close">
        <MeHelp title={say("app.move.done_title")} lines={[["key", `${say("app.move.row_keys_name")}: ${say("app.move.row_keys")}`], ["hide", `${say("app.move.row_stays_name")}: ${say("app.move.row_stays")}`]]} />
      </Top>
      <Fill mid col className="rw-move-gap">
        <Card className={bare ? "rw-center rw-move-over rw-move-bare" : "rw-center rw-move-over"}>
          <Orb hero big icon="check" />
          <h1 className="rw-h1" data-testid="move-done">{say("app.move.done_title")}</h1>
          <p className="rw-lead">{say("app.move.done_body")}</p>
        </Card>
        {!bare && <Devices done here="left" left={{ name: thisDevice(), text: say("rw.move.forgot") }} right={{ name: say("rw.move.new_device"), text: say("rw.move.lives_here") }} />}
      </Fill>
      <Foot col><Button onClick={onGone} data-testid="move-exit">{say("app.move.to_start")}<Ico name="chev" size={20} /></Button></Foot>
    </RwScreen>
  );
}

/** What stays or is kept: the sign, the name, the words at the right. */
const Fact = ({ icon, name, value, testid }: { icon: string; name: string; value: string; testid: string }) => (
  <p data-testid={testid}><Ico name={icon} size={20} /><b>{name}</b><span>{value}</span></p>
);
/** What is left of the code's life, 0…1, as a ring round the clock. */
const Ring = ({ left }: { left: number }) => (
  <span className="rw-move-ring" aria-hidden="true">
    <svg width={56} height={56} viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" /><circle cx="28" cy="28" r="24" pathLength={1} style={{ "--left": left } as CSSProperties} /></svg>
    <Ico name="clock" size={24} />
  </span>
);
const StopIco = () => (
  <svg className="rw-ico" width={20} height={20} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round" aria-hidden="true"><path d="M10 10H38V38H10Z" /></svg>
);

// In «Me» the list of its pages stands at the side of 1440 (MeSide); once approved, Me hands the whole screen to DepartureDone (onApproved).
export function Departure({ client, onBack, onGone, onApproved }: { client: Client; onBack: () => void; onGone: () => void; onApproved?: () => void }) {
  const pane = useContext(InPane), side = useContext(MeSide);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<Leaving | null>(null);
  const [state, setState] = useState<MoveState>("waiting");
  const [left, setLeft] = useState(0);
  const input = useRef<HTMLInputElement | null>(null);
  const padded = useRef(false);
  const field = useId();
  useEffect(() => { const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 0); return () => clearTimeout(t); }, []);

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

  // the sixth digit of the pad asks for the code by itself; typed on a keyboard it waits for the button
  useEffect(() => { if ((pane || padded.current) && !out && canOpen(pin, busy)) void open(); }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state === "approved") onApproved?.(); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state === "approved") return pane ? null : <DepartureDone onGone={onGone} />;

  const ending = endingOf(state);
  const errorBox = <Bad error={error} />;
  const flow = <Top note={<span className="rw-h3 rw-move-flow">{say("app.move.out_title")}</span>} onBack={onBack} backTestid="move-back" />;
  const screen = (children: ReactNode) => (
    <RwScreen name="departure" title={label("app.move.out_title")} tab="me" sub aside={side} asideSide="start" asideLabel={say("app.tab.me")} data-state={out ? state : "start"}>{children}</RwScreen>
  );

  if (ending) return screen(<>
    {flow}
    <Fill mid col>
      <Card className="rw-center rw-move-over"><Orb icon="move" /><h1 className="rw-h2" data-testid="move-ending">{say(ending)}</h1>{errorBox}</Card>
    </Fill>
    <Foot col><Button kind="soft" onClick={onBack} data-testid="move-back-end">{say("app.reg.back")}</Button></Foot>
  </>);

  // the head and the line under it are one thing for a reader of the screen (testid move-head)
  if (!out) return screen(
    <form className="rw-form" onSubmit={(e: FormEvent) => { e.preventDefault(); void open(); }} data-testid="move-head">
      <Top title={say("app.move.head")} onBack={onBack} backTestid="move-back" />
      <Fill mid className="rw-move-duo" data-tight="">
        <Stack className="rw-move-told">
          <p className="rw-sub">{say("app.move.head_line")}</p>
          <div className="rw-move-what" data-testid="move-what">
            <Devices flat here="left" left={{ name: thisDevice(), text: say("app.move.row_device"), testid: "move-row-device" }} right={{ name: say("rw.move.new_device"), text: say("rw.move.talks_move"), testid: "move-row-talks" }} />
            <Card className="rw-move-facts rw-rise" style={nth(1)}>
              <Fact testid="move-row-keys" icon="key" name={say("app.move.row_keys_name")} value={say("app.move.row_keys")} />
              <Fact testid="move-row-stays" icon={"hide"} name={say("app.move.row_stays_name")} value={say("app.move.row_stays")} />
            </Card>
          </div>
          {/* What cannot be undone is said on the screen, before the PIN (§8.2). */}
          <div className="rw-move-warn rw-rise" style={nth(2)} data-testid="move-price"><p className="rw-h3">{say("app.move.undone_title")}</p><p>{say("app.move.undone_body")}</p></div>
        </Stack>
        <Stack className="rw-move-pad">
          <label htmlFor={field} className="rw-h3 rw-move-mid">{say(pane ? "app.move.current_pin" : "app.move.pin_start")}</label>
          <PinDots value={pin} length={PIN_LENGTH} bad={error !== null}>
            <input id={field} type="password" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" spellCheck={false} maxLength={PIN_LENGTH} aria-label={say("web.ui.pinName")} value={pin}
              onChange={(e) => setPin(pinDigits(e.target.value))} onPaste={(e) => { e.preventDefault(); setPin(pinDigits(e.clipboardData.getData("text"))); }}
              ref={input} data-testid="move-pin" />
          </PinDots>
          {errorBox}
          <Keys tight onKey={(k) => { padded.current = true; setPin((p) => padPressed(p, k)); }} off={busy} />
          <Button type="submit" wait={busy} off={!canOpen(pin, busy)} data-testid="move-go">{say("app.move.get_code")}</Button>
        </Stack>
      </Fill>
    </form>);

  if (state === "claimed" && out.claimant) {
    const seen = seenWords(out.seenAt, Date.now());
    return screen(<>
      {flow}
      <Fill mid className="rw-move-duo">
        <Stack gap={16} className="rw-move-told">
          <Devices here="left" left={{ name: thisDevice(), text: say("rw.move.signs") }} right={{ name: say("rw.move.new_device"), text: say("rw.move.signs_too") }} />
          <Stack gap={8}><h1 className="rw-h1">{say("app.move.asks")}</h1><p className="rw-lead rw-move-lead">{say("app.move.asks_sub")}</p></Stack>
          <Card className="rw-move-who">
            <Line><Face>{initialOf(out.claimant.label)}</Face><div className="rw-grow"><p className="rw-h3" data-testid="move-label">{out.claimant.label}</p><p className="rw-sub">{say(seen.key, seen.values)}</p></div></Line>
          </Card>
        </Stack>
        <Stack gap={16} className="rw-move-pad">
          <Signs four chars={[...out.check]} label={say("app.move.asks_sub")} testid="move-check" />
          {errorBox}
          <Line>
            <Button kind="danger" icon="close" off={busy} onClick={() => void decide(false)} data-testid="move-no">{say("app.move.no")}</Button>
            <Button icon="check" off={busy} onClick={() => void decide(true)} data-testid="move-yes">{say("app.move.yes")}</Button>
          </Line>
        </Stack>
      </Fill>
    </>);
  }

  const signs = [...out.groups.join("")];
  return screen(<>
    {flow}
    <Fill mid className="rw-move-duo">
      <Stack gap={16} className="rw-move-told">
        <Devices here="left" left={{ name: thisDevice(), text: say("rw.move.shows_code") }} right={{ name: say("rw.move.new_device"), text: say("rw.move.waits_code") }} />
        <h1 className="rw-h1">{say("app.move.type_there")}</h1>
        <div className="rw-move-life"><Ring left={out.expiresIn > 0 ? left / out.expiresIn : 0} /><p data-testid="move-life">{say("app.move.lives", { m: Math.floor(left / 60), s: left % 60 })}</p></div>
      </Stack>
      <Stack gap={16} className="rw-move-pad">
        <Signs chars={signs} label={signs.join(" ")} testid="move-code" />
        {errorBox}
        <Button kind="soft" off={busy} onClick={() => void decide(false)} data-testid="move-stop"><StopIco />{say("app.move.stop")}</Button>
      </Stack>
    </Fill>
  </>);
}
