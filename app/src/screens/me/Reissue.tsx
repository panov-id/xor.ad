// The redesign's me-reissue (T-090.10; newdesign4 135–137): a new paper code
// (web screens/Reissue.tsx, depth/core/recovery.ts). 135: the current code, one field over the four groups, checked on
// this device against the long key it holds (isCurrentCode: nobody writes down a code that a wrong current one will never let
// become real); «Lost it?» leads to the move. 136: the new code, shown once, «I wrote it down». 137: two groups
// typed back (a random pair, below); «Check» is the one call to the node (reissue: the node takes the new code and drops the old in one
// transaction), then the long key under the new code goes into the record on this disk (vault.ts rememberWrappedLongKey), so
// a later reissue opens it after a reload. If that save fails the node has already swapped the codes: 136 comes back with the new
// code and app.reissue.save_failed in its «later» line, «I wrote it down» leaves. The two groups of 137 are a random pair
// (pickPlaces, picked at «I wrote it down»), as the archive's «group 3 and group 1». The back of 136 goes to 135 and of 137 to 136: nothing was sent yet, the new code stays.
// Testids: reissue-back, reissue-title, reissue-sub, reissue-current, reissue-next, reissue-lost, reissue-code, reissue-stops, reissue-wrote,
// reissue-groups, reissue-group-1/2, reissue-hint, reissue-confirm, error.
import { Fragment, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Client } from "@sdk/client.ts";
import { newPaperCode, paperGroups } from "@sdk/paper.ts";
import { isCurrentCode, reissue } from "@sdk/recovery.ts";
import type { Outcome } from "@sdk/recovery.ts";
import { layOutGroups } from "@sdk/register.ts";
import { brand } from "@brand";
import { failedLine, label, say } from "../../i18n";
import { Button, Fill, Foot, Group, Ico, List, nth, Orb, Row, Stack, Top } from "../../rw";
import { rememberWrappedLongKey } from "../../vault";
import { Bad, MeHelp } from "./look";
import { MeScreen } from "./MeList";
import { asPaperText, codeChars, doneReady, groupsAgree, nextReady, notACode, pickPlaces, refusalLine } from "./reissue-logic";
import { CODE_LENGTH } from "./restore-logic";

const GROUP = 4;
const FOUR = [0, 1, 2, 3];

export function Reissue({ client, onDone, onBack, onLost }: { client: Client; onDone: () => void; onBack: () => void; onLost: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [current, setCurrent] = useState("");
  const [next] = useState(() => newPaperCode());
  const [typed, setTyped] = useState<string[]>(["", ""]);
  const [places, setPlaces] = useState<[number, number]>(() => pickPlaces());
  const [saveFailed, setSaveFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const groups = paperGroups(next);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  async function check_() {
    if (!nextReady(current, busy)) return;
    const bad = notACode(current);
    if (bad) return setError(say(bad));
    setBusy(true);
    setError(null);
    try {
      if (!await isCurrentCode(client, asPaperText(current))) return setError(say("restore.noMatch"));
      setStep(2);
    } catch (e) {
      setError(failedLine(e));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!doneReady(typed, busy)) return;
    if (!groupsAgree(groups, typed, places)) return setError(say("web.reissue.mismatch"));
    setBusy(true);
    setError(null);
    try {
      const outcome = await reissue(client, asPaperText(current), next);
      if (!outcome.ok) {
        const line = refusalLine(outcome as Extract<Outcome, { ok: false }>);
        setBusy(false);
        return setError(say(line.key, line.values));
      }
    } catch (e) {
      setBusy(false);
      return setError(failedLine(e));
    }
    // the node has the new code now and the old one is gone: a failed save here is not «try again», the person must keep the new paper
    try {
      await rememberWrappedLongKey(client);
    } catch {
      // back to the new code on screen, the line says it is the one that works; «I wrote it down» leaves
      setSaveFailed(true);
      setBusy(false);
      setError(null);
      return setStep(2);
    }
    setBusy(false);
    onDone();
  }

  const write = (index: number, raw: string) => {
    const laid = layOutGroups(typed, index, raw, places);
    setTyped(laid.next);
    if (laid.focus !== null) inputs.current[laid.focus]?.focus();
  };
  const head = {
    // held while the node call is out: leaving then would let the old code die with nothing on screen
    onBack: () => { if (busy) return; if (saveFailed) return onDone(); if (step === 1) return onBack(); setStep(step === 3 ? 2 : 1); setTyped(["", ""]); setError(null); },
  };
  const wrote = () => { if (saveFailed) return onDone(); setPlaces(pickPlaces()); setTyped(["", ""]); setError(null); setStep(3); };
  const lead = (title: string, sub: string) => (
    <Stack gap={8} center>
      <Orb icon="paper" />
      <h2 className="rw-h1" data-testid="reissue-title">{title}</h2>
      <p className="rw-lead" data-testid="reissue-sub">{sub}</p>
    </Stack>
  );
  let body: ReactNode, foot: ReactNode;
  if (step === 1) {
    const at = Math.min(Math.floor(current.length / GROUP), 3);
    body = (
      <>
        {lead(say("app.reissue.current_title"), say("app.reissue.current_lead"))}
        <div className="rw-me-cells" data-bad={error ? "" : undefined}>
          {FOUR.map((g) => <Group key={g} n={g + 1} on={g === at} aria-hidden="true">{current.slice(g * GROUP, g * GROUP + GROUP) || "\u00a0"}</Group>)}
          <input className="rw-me-over" type="text" aria-label={say("restore.code")} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={current}
            onChange={(e) => setCurrent(codeChars(e.target.value))} onPaste={(e) => { e.preventDefault(); setCurrent(codeChars(e.clipboardData.getData("text"))); }}
            onKeyDown={(e) => { if (e.key === "Enter") void check_(); }} disabled={busy} aria-invalid={!!error || undefined} maxLength={CODE_LENGTH * 2} data-testid="reissue-current" />
        </div>
        <Bad error={error} />
        <List>
          <Row icon="shield" title={say("app.reissue.current_sub")} />
          <Row icon="hourglass" title={say("rw.me.code_stops")} />
          <Row icon="device" title={say("app.reissue.lost", { name: brand.name })} go onClick={onLost} data-testid="reissue-lost" />
        </List>
      </>
    );
    foot = <Button wait={busy} off={!nextReady(current, busy)} onClick={() => void check_()} data-testid="reissue-next">{busy ? say("web.unlock.asking") : <>{say("app.reissue.next")}<Ico name="chev" size={20} /></>}</Button>;
  } else if (step === 2) {
    body = (
      <>
        {lead(say("app.reissue.write_title"), say("app.reissue.new_sub"))}
        {/* the number of a group is drawn by CSS (data-n): the text of reissue-code stays the code alone */}
        <div className="rw-me-cells" data-testid="reissue-code">
          {groups.map((g, i) => <Fragment key={i}><span className="rw-group rw-me-cell rw-rise" style={nth(i)} data-n={i + 1}>{g}</span>{" "}</Fragment>)}
        </div>
        <List>
          <Row icon="alert" title={say("app.reissue.stops")} data-testid="reissue-stops" />
          <Row icon={saveFailed ? "alert" : "info"} tone={saveFailed ? "danger" : undefined} title={<span role="status">{say(saveFailed ? "app.reissue.save_failed" : "app.reissue.later")}</span>} data-testid="reissue-later" />
        </List>
      </>
    );
    foot = <Button icon="check" onClick={wrote} data-testid="reissue-wrote">{say("app.reg.wrote")}</Button>;
  } else {
    const onKey = (i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") void confirm();
      else if (e.key === "Backspace" && (typed[i] ?? "") === "" && i > 0) { e.preventDefault(); inputs.current[i - 1]?.focus(); }
    };
    body = (
      <>
        {lead(say("app.reg.check_title"), say("app.reissue.check_sub", { a: places[0], b: places[1] }))}
        <div className="rw-me-cells" data-pair="" data-bad={error ? "" : undefined} data-testid="reissue-groups">
          {places.map((n, i) => (
            <label key={i} className="rw-group rw-me-cell" data-n={n}>
              <input type="text" aria-label={say("app.reissue.group", { n })} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={typed[i] ?? ""}
                ref={(node) => { inputs.current[i] = node; }} onChange={(e) => write(i, e.target.value)}
                onPaste={(e) => { e.preventDefault(); write(i, e.clipboardData.getData("text")); }} onKeyDown={onKey(i)}
                disabled={busy} aria-invalid={!!error || undefined} data-testid={`reissue-group-${i + 1}`} />
            </label>
          ))}
        </div>
        <Bad error={error} />
        <p className="rw-sub rw-me-mid" data-testid="reissue-hint">{say("app.reissue.hint")}</p>
      </>
    );
    foot = <Button icon="check" wait={busy} off={!doneReady(typed, busy)} onClick={() => void confirm()} data-testid="reissue-confirm">{busy ? say("web.unlock.asking") : say("app.reissue.check")}</Button>;
  }
  const title = label("reissue.title");
  return (
    <MeScreen name={`reissue-${step}`} title={title}>
      <Top title={title} onBack={head.onBack} backTestid="reissue-back" col>
        <MeHelp title={title} lines={[["paper", say("app.reg.paper_sub")], ["hourglass", say("rw.me.code_stops")], ["info", say("app.reissue.hint")]]} />
      </Top>
      <Fill mid col className="rw-me-gap">{body}</Fill>
      <Foot col>{foot}</Foot>
    </MeScreen>
  );
}
