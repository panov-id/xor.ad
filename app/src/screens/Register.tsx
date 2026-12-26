// register-1, -2, -2b, -3, -3-check (T-090, docs/design/canvas/redesign/src/entry.html; SCREENS_spec §2–5а): the web's registration
// (web/src/screens/Register.tsx) in the redesign. Three steps, as the web has them:
//   1 · who you are: a name up to 24 graphemes, an age from 13, the consent to the three documents;
//   2 · the PIN, then 2b · the same PIN again on its own screen, each on the PIN's own pad (pin-flow.ts; sheets
//       register-2 and register-2b): the sixth digit moves on by itself, a repeat that differs is typed again and says so (the third miss goes back),
//       an easy PIN warns on the repeat and does not stop;
//   3 · the paper code, shown once, then two of its four groups typed back, a new pair each time (pin-flow.ts pickPair).
// Every rule is the SDK's (depth/core/register.ts, shared with the web), the registration itself too
// (enroll.ts registerIdentity, openSealed); this file is the words, the screen and the order of calls.
// The same testids as the web's: name, age, next, pin, pin-again, register, paper-code, paper-say,
// paper-groups, confirm, steps, error, register-left, register-age-min, legal-links, legal-link-<doc>; and wrote, show-again,
// register-back, pad-eye. The asked groups are on paper-groups as data-pair="1,4" and on each input as data-group.
//
// The record is kept on this disk at once, as the web does (vault.ts registerAndKeep: IndexedDB "xor-vault", the
// reload grace armed), so a reload after step two finds an identity and asks its PIN (Unlock.tsx).
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { brand } from "@brand";
import { Client } from "@sdk/client.ts";
import { openSealed, type Record_ } from "@sdk/enroll.ts";
import { acceptAll, acceptedKey, documentAddress, inLegalOrder, keepAcceptedIn, type LegalRevision, readAcceptedIn, readManifest } from "@sdk/legal.ts";
import { readPaperText } from "@sdk/paper_text.ts";
import { newPaperCode, paperGroups } from "@sdk/paper.ts";
import { obviousPin } from "@sdk/pin.ts";
import {
  AGE_MIN, layOutGroups, lettersLeft, NAME_MAX, ageDigits, isYoung, pinDigits, refusalOf, whyGroups, whyNext, whyPin,
} from "@sdk/register.ts";
import { API_KEY, NODE_BASE } from "../config";
import { failedLine, say } from "../i18n";
import { Button, Card, Check, Field, Fill, Foot, Ico, Key, Keys, Line, List, nth, PinDots, Row, Stack } from "../rw";
import { registerAndKeep } from "../vault";
import { Entry, EntryTop, Title } from "./entry-parts";
import { PIN_CELLS } from "./register-parts";
import { youngInTelegram } from "../shell/telegram";
import { afterDigits, pickPair, pressed as padPressed, type PinStage } from "./pin-flow";

const storage = (): Storage | null => { try { return localStorage; } catch { return null; } };

// What the node's refusal means to the person (the reading is the SDK's, register.ts refusalOf).
function refusalLine(e: unknown): string {
  const r = refusalOf(e);
  if (r.kind === "limit") return say("web.register.limit");
  if (r.kind === "refused") return say("web.register.refused", { status: r.status });
  return say("web.register.failed");
}

// Accept on the node and keep what went through (web screens/Legal.tsx acceptAndKeep, the same key).
async function acceptAndKeep(client: Client, revisions: LegalRevision[]): Promise<void> {
  const key = acceptedKey(brand.name, client.identityId!);
  const { accepted } = await acceptAll(client, revisions, readAcceptedIn(storage(), key));
  keepAcceptedIn(storage(), key, accepted);
}

export type Seated = { client: Client; sealed: "ok" | "failed" | "unlocked" | "unlocked-new-wrap" };

export function Register({ onDone, onRestore, onArrive, onBack }: { onDone: (seated: Seated) => void; onRestore: () => void; onArrive: () => void; onBack: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stage, setStage] = useState<PinStage>("pin");
  const [mismatch, setMismatch] = useState(false);
  const [misses, setMisses] = useState(0);
  const [checking, setChecking] = useState(false);
  const [pair, setPair] = useState(() => pickPair(null));
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [consent, setConsent] = useState(false);
  const [pin, setPin] = useState("");
  const [pinAgain, setPinAgain] = useState("");
  const [pressed, setPressed] = useState(0);
  useEffect(() => setPressed(0), [step]);
  const [code] = useState(() => newPaperCode());
  const [typed, setTyped] = useState<string[]>(["", ""]);
  const [first, second] = typed;
  const why = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [made, setMade] = useState<{ client: Client; record: Record_; share: Uint8Array } | null>(null);
  // The face's legal revisions: the one consent names all three documents, each with its link; ticked,
  // every revision is accepted once the paper code is confirmed. None on this node (503) or not
  // reachable: the consent alone.
  const [revisions, setRevisions] = useState<LegalRevision[] | null>(null);
  useEffect(() => {
    readManifest(new Client(NODE_BASE, API_KEY)).then((m) => setRevisions(m && m.length ? m : null), () => setRevisions(null));
  }, []);

  const groups = paperGroups(code);
  const youngHere = youngInTelegram(age) && !isYoung(age);
  const young = isYoung(age) || youngHere;
  const nextWhy = whyNext({ name, age, consent }) ?? (youngHere ? "young" : null);
  const reasonNext = youngHere && nextWhy === "young" ? say("app.telegram.young") : nextWhy ? say(`web.register.why_${nextWhy}`) : null;
  const pinWhy = whyPin(pin, pinAgain);
  const reasonGroups = whyGroups(first, second, true) ? say("web.register.why_groups") : null;
  const restartPin = () => { setPin(""); setPinAgain(""); setMismatch(false); setMisses(0); setStage("pin"); };

  // The sixth digit moves on: to the repeat, or, repeated, to the creation; a repeat that differs is typed again.
  useEffect(() => {
    if (step !== 2 || busy) return;
    const move = afterDigits({ stage, pin, again: pinAgain, mismatch, misses });
    if (move.stage === stage && !move.create && move.misses === misses) return;
    const t = setTimeout(() => {
      setStage(move.stage); setPin(move.pin); setPinAgain(move.again); setMismatch(move.mismatch); setMisses(move.misses ?? 0);
      if (move.create) void register();
    }, move.create ? 0 : 180);
    return () => clearTimeout(t);
  }, [step, stage, pin, pinAgain]);

  async function register() {
    if (busy || pinWhy) return;
    setBusy(true);
    setError(null);
    try {
      setMade(await registerAndKeep({ name: name.trim(), age: Number(age) }, { pin, paperCode: code }));
      setStep(3);
    } catch (e) {
      setError(refusalLine(e));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!made || busy || reasonGroups) return;
    if (readPaperText(first) !== groups[pair[0]] || readPaperText(second) !== groups[pair[1]]) { setError(say("web.register.groups_mismatch")); return; }
    setBusy(true);
    setError(null);
    try {
      await made.client.confirmPaperCode();
      // The consent of step one goes to the node now: a signed accept is taken only once the paper code is
      // confirmed. A failure here is not the registration's (the web's screen 15 is the way back).
      if (revisions) await acceptAndKeep(made.client, revisions).catch(() => null);
      // The seal is a seal: the same PIN and the share the node just gave open it.
      let sealed: "ok" | "failed" = "failed";
      try { await openSealed(made.record, pin, made.share); sealed = "ok"; } catch { /* the line says failed */ }
      // The share has done its one job here; it does not outlive this screen.
      made.share.fill(0);
      setMade(null);
      onDone({ client: made.client, sealed });
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  const ordered = revisions ? inLegalOrder(revisions) : [];
  const docOf = (doc: "terms" | "privacy") => ordered.find((r) => r.document === doc)?.document ?? doc;

  // screen 02: «back» leaves for the start; 03 goes to 02; 04 starts the PIN over («Lost it? Go back»); 05a goes to 05.
  // On 05 the identity is made already: no way back from it.
  const back = step === 1 ? onBack : step === 2 ? (stage === "again" ? restartPin : () => setStep(1)) : checking ? () => setChecking(false) : null;
  const screenId = step === 1 ? "register-1" : step === 2 ? (stage === "again" ? "register-2b" : "register-2") : checking ? "register-3-check" : "register-3";

  // The foot: the reason the primary is shut (read at once, drawn after a press on it), then the primary, grey while shut.
  // `aria-disabled`, never `disabled`: it keeps its focus.
  const foot = (reason: string | null, pending: boolean, button: { testid: string; word: string; onClick: () => void }) => (
    <Foot rows onClickCapture={(e) => { if ((e.target as Element).closest('[aria-disabled="true"]')) setPressed((n) => n + 1); }}>
      {reason && <p key={pressed} id={why} className={pressed > 0 ? "rw-bad" : "sr-only"} data-pressed={pressed > 0 ? "yes" : undefined} role={pressed > 0 ? "alert" : undefined}>{reason}</p>}
      <Button off={!!reason} wait={pending} aria-describedby={reason ? why : undefined} onClick={button.onClick} data-testid={button.testid}>{pending ? say("web.register.waiting") : button.word}</Button>
    </Foot>
  );

  const goBack = back ? () => { if (!busy) back(); } : undefined;
  const ageLess = () => { if (Number(age) > AGE_MIN) setAge(ageDigits(String(Number(age) - 1))); else if (!age) setAge(String(AGE_MIN)); };
  const ageMore = () => setAge(ageDigits(String(Math.max(AGE_MIN - 1, Number(age) || 0) + 1)));
  const again = stage === "again";
  let body: ReactNode, title: string;
  if (step === 1) {
    title = say("app.reg.who");
    body = (
      <>
        <Title note={`${say("app.reg.who_1")}\n${say("app.reg.who_2")}`}>{title}</Title>
        <Fill className="rw-entry-fill rw-entry-who">
          <div className="rw-rise">
            <Field label={say("app.reg.name")} value={name} onChange={setName} count={<span data-testid="register-left">{`${NAME_MAX - lettersLeft(name)} / ${NAME_MAX}`}</span>}
              autoComplete="nickname" maxLength={64} data-testid="name" />
          </div>
          <Stack gap={8} className="rw-rise" style={nth(1)}>
            <p className="rw-lbl" aria-hidden="true">{say("app.reg.age")}</p>
            <div className="rw-entry-age">
              <button type="button" className="rw-entry-tile" aria-label={say("app.reg.age_less")} aria-disabled={Number(age) <= AGE_MIN || undefined} onClick={ageLess} data-testid="age-less"><Ico name="back" /></button>
              <input className="rw-entry-tile" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="—" aria-label={say("app.reg.age")} value={age} aria-invalid={young}
                onChange={(e) => setAge(ageDigits(e.target.value))} data-testid="age" />
              <button type="button" className="rw-entry-tile" aria-label={say("app.reg.age_more")} onClick={ageMore} data-testid="age-more"><Ico name="chev" /></button>
            </div>
            {young && <p className="rw-bad rw-rise" role="alert" data-state="young" data-testid="register-age-min">{say(youngHere ? "app.telegram.young" : "web.register.age_min")}</p>}
          </Stack>
          <div className="rw-rise" style={nth(2)}>
            <Check checked={consent} onChange={setConsent} data-testid="consent">
              <span data-testid="legal-links">{say("app.reg.agree").split(/(\{terms\}|\{privacy\})/).map((part, i) => {
                const doc = part === "{terms}" ? "terms" : part === "{privacy}" ? "privacy" : null;
                return doc ? <a key={i} className="rw-link" href={documentAddress(brand.host, docOf(doc))} target="_blank" rel="noopener noreferrer" data-testid={`legal-link-${doc}`}
                  onClick={(e) => e.stopPropagation()}>{say(`app.splash.${doc}`)}</a> : part;
              })}</span>
            </Check>
          </div>
          <Stack gap={8} className="rw-entry-low-end">
            <p className="rw-lbl" data-testid="register-have">{say("app.reg.have")}</p>
            <List>
              <Row icon="doc" title={say("app.reg.have_code")} go onClick={() => onRestore()} data-testid="restore" />
              <Row icon="device" title={say("app.reg.have_move")} go onClick={() => onArrive()} data-testid="arrive" />
            </List>
          </Stack>
        </Fill>
        {foot(reasonNext, false, { testid: "next", word: say("web.offer.continue"), onClick: () => setStep(2) })}
      </>
    );
  } else if (step === 2) {
    title = say(again ? "app.reg.pin_repeat" : "app.reg.pin_make");
    const typing = (set: (v: string) => void) => (v: string) => { set(v); setMismatch(false); };
    body = (
      <PinStep stage={stage} pin={pin} again={pinAgain} mismatch={mismatch} busy={busy} setPin={typing(setPin)} setAgain={typing(setPinAgain)}
        onKey={(k) => (again ? typing(setPinAgain)(padPressed(pinAgain, k)) : typing(setPin)(padPressed(pin, k)))}
        note={error && <p className="rw-bad" role="alert" data-testid="error">{error}</p>}
        retry={error && !busy && again && pinAgain.length === PIN_CELLS ? <Foot rows><Button icon="refresh" onClick={() => void register()} data-testid="register-retry">{say("app.feed.retry")}</Button></Foot> : null} />
    );
  } else if (!checking) {
    title = say("app.reg.paper_your");
    body = (
      <>
        <Title note={`${say("app.reg.paper_1")}\n${say("app.reg.paper_2")}`}>{title}</Title>
        <Fill mid className="rw-entry-fill">
          {/* the number over a group is drawn from data-n, so the text of `paper-code` stays "K7QM 2XWD PL4R 9FTE" */}
          <p className="rw-entry-cells" data-testid="paper-code">
            {groups.map((g, i) => <span key={i} className="rw-group rw-entry-cell rw-rise" style={nth(i)} data-n={i + 1}>{g}{i < groups.length - 1 ? " " : ""}</span>)}
          </p>
          <Card className="rw-rise" style={nth(4)}><Told icon="doc" line={say("app.reg.paper_tile_1", { name: brand.name })} quiet={say("app.reg.paper_tile_2")} /></Card>
        </Fill>
        <Foot rows><Button icon="pen" onClick={() => { setTyped(["", ""]); setError(null); setChecking(true); }} data-testid="wrote">{say("app.reg.wrote")}</Button></Foot>
      </>
    );
  } else {
    title = say("app.reg.check_title");
    body = (
      <>
        <Title note={`${say("app.reg.check_1", { a: pair[0] + 1, b: pair[1] + 1 })}\n${say("app.reg.check_2")}`}>{title}</Title>
        <Fill mid className="rw-entry-fill rw-entry-check">
          <Stack gap={8}>
            <GroupsStep pair={pair} typed={typed} setTyped={(v) => { setTyped(v); setError(null); }} wrong={!!error} />
            {error && <p className="rw-bad" role="alert" data-testid="error">{error}</p>}
          </Stack>
          <Stack gap={8}>
            <p className="rw-lbl">{say("app.reg.check_none")}</p>
            <List><Row icon="refresh" title={say("app.reg.check_again")} go onClick={() => { setPair((p) => pickPair(p)); setChecking(false); }} data-testid="show-again" /></List>
          </Stack>
        </Fill>
        {foot(reasonGroups, busy, { testid: "confirm", word: say("app.reg.done"), onClick: () => void confirm() })}
      </>
    );
  }
  return (
    <Entry name={screenId} title={title}>
      <EntryTop onBack={goBack} backTestid="register-back" now={step} of={3} label={say("web.register.step", { n: step, m: 3 })} testid="steps" />
      {body}
    </Entry>
  );
}

/** What a thing is for: its mark, a line, a quiet line under it (register-2, -2b, -3); `accent` takes the quiet line's place and is said at once. */
function Told({ icon, line, quiet, accent }: { icon: string; line: string; quiet: string; accent?: string | null }) {
  return (
    <Line data-testid="register-tile">
      <span className="rw-ink"><Ico name={icon} size={24} /></span>
      <div className="rw-grow">
        <p className="rw-h3 rw-entry-told">{line}</p>
        {accent ? <p className="rw-sub rw-entry-bad" role="alert" data-testid="pin-mismatch">{accent}</p> : <p className="rw-sub">{quiet}</p>}
      </div>
    </Line>
  );
}

/** The PIN's two screens (register-2, -2b); `make` gives the first its own words where another flow borrows them (restore: «PIN for this
 *  device»). `retry` takes the pad's place. */
export function PinStep({ stage, pin, again, mismatch, busy, onKey, setPin, setAgain, note, retry, make }: {
  stage: PinStage; pin: string; again: string; mismatch: boolean; busy: boolean; onKey: (k: string) => void;
  setPin: (v: string) => void; setAgain: (v: string) => void; note: ReactNode; retry: ReactNode;
  make?: { title: string; sub: string; icon: string; line: string; quiet: string };
}) {
  const first = stage === "pin";
  const value = first ? pin : again, set = first ? setPin : setAgain;
  // SCREENS_spec §3а: «show digits» lasts while on this screen; it goes off on leaving it or when the app is hidden
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(false);
    const hide = () => { if (document.hidden) setShown(false); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [stage]);
  return (
    <>
      <Title note={first && make ? make.sub : say(first ? "app.reg.pin_make_1" : "app.reg.pin_repeat_1")}>{first && make ? make.title : say(first ? "app.reg.pin_make" : "app.reg.pin_repeat")}</Title>
      <Fill mid className="rw-entry-fill">
        <Card className="rw-entry-pin rw-rise" data-stage={stage}>
          <PinDots value={value} length={PIN_CELLS} shown={shown} bad={mismatch}>
            <input key={stage} type={shown ? "text" : "password"} inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" spellCheck={false}
              aria-label={first ? say("web.ui.pinName") : say("web.register.pin_again")} value={value} onChange={(e) => set(pinDigits(e.target.value))}
              disabled={busy} aria-invalid={mismatch || undefined} data-testid={first ? "pin" : "pin-again"} />
          </PinDots>
          {!first && pin.length === PIN_CELLS && obviousPin(pin) && <p className="rw-entry-warn" role="status">{say("app.reg.easy_pin")}</p>}
          {busy && <p className="rw-sub" role="status" data-testid="register-busy">{say("web.register.waiting")}</p>}
          {note}
          <div className="rw-entry-rule" />
          {first
            ? <Told icon={make?.icon ?? "lock"} line={make?.line ?? say("app.reg.pin_tile_1", { name: brand.name })} quiet={make?.quiet ?? say("app.reg.pin_tile_2")} />
            : <Told icon="refresh" line={say("app.reg.again_1")} quiet={say("app.reg.again_2")} accent={mismatch ? say("app.reg.pin_differ") : null} />}
        </Card>
      </Fill>
      {retry || <Keys onKey={onKey} off={busy} first={<Key label={say(shown ? "app.reg.hide" : "app.reg.show")} icon="eye" on={shown} onClick={() => setShown((x) => !x)} testid="pad-eye" />} />}
    </>
  );
}

// SCREENS_spec §5a: two groups of the four, a new pair each time; the other two are closed and dim.
function GroupsStep({ pair, typed, setTyped, wrong }: { pair: readonly [number, number]; typed: string[]; setTyped: (v: string[]) => void; wrong: boolean }) {
  const ids = [useId(), useId()];
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const places = [pair[0] + 1, pair[1] + 1] as const;
  // the screen's own focus goes to the title (shell/Screen.tsx); the first group takes it after that
  useEffect(() => { const t = setTimeout(() => inputs.current[0]?.focus(), 0); return () => clearTimeout(t); }, [pair]);
  const write = (index: number, raw: string) => {
    const { next, focus } = layOutGroups(typed, index, raw, places);
    setTyped(next);
    if (focus !== null) inputs.current[focus]?.focus();
  };
  return (
    <div className="rw-entry-cells" role="group" aria-label={say("app.reg.check_title")} data-testid="paper-groups" data-pair={places.join(",")} data-shake={wrong ? "" : undefined}>
      {[0, 1, 2, 3].map((g) => {
        const i = pair.indexOf(g);
        if (i < 0) return <span key={g} className="rw-group rw-entry-cell" data-shut="" data-n={g + 1} aria-hidden="true">••••</span>;
        return (
          <label key={g} className="rw-group rw-entry-cell" htmlFor={ids[i]} data-n={g + 1}>
            <input id={ids[i]} aria-label={say("app.reg.type_group", { n: g + 1 })} autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={9}
              value={typed[i] ?? ""} aria-invalid={wrong || undefined} data-group={g + 1} ref={(node) => { inputs.current[i] = node; }}
              onChange={(e) => write(i, e.target.value)} onPaste={(e) => { e.preventDefault(); write(i, e.clipboardData.getData("text")); }}
              onKeyDown={(e) => { if (e.key === "Backspace" && (typed[i] ?? "") === "" && i > 0) { e.preventDefault(); inputs.current[i - 1]?.focus(); } }} />
          </label>
        );
      })}
    </div>
  );
}
