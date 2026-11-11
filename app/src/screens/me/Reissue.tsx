// newdesign4 135–137 reissue (kypros-*.html, generated: me-reissue-{1,2,3}*.gen.tsx at 390/820/1440): a new paper code
// (web screens/Reissue.tsx, depth/core/recovery.ts). 135: the current code, one field over the archive's four boxes, checked on
// this device against the long key it holds (isCurrentCode: nobody writes down a code that a wrong current one will never let
// become real); «Lost it?» leads to the move. 136: the new code, shown once, «I wrote it down». 137: two groups
// typed back (a random pair, below); «Check» is the one call to the node (reissue: the node takes the new code and drops the old in one
// transaction), then the long key under the new code goes into the record on this disk (vault.ts rememberWrappedLongKey), so
// a later reissue opens it after a reload. If that save fails the node has already swapped the codes: 136 comes back with the new
// code and app.reissue.save_failed in its «later» line, «I wrote it down» leaves. The two groups of 137 are a random pair
// (pickPlaces, picked at «I wrote it down»), as the archive's «group 3 and group 1». The back of 136 goes to 135 and of 137 to 136: nothing was sent yet, the new code stays.
// Testids: reissue-back, reissue-current, reissue-next, reissue-lost, reissue-code, reissue-wrote, reissue-group-1/2,
// reissue-confirm, error.
import { useContext, useRef, useState, type ChangeEvent, type ClipboardEvent, type KeyboardEvent } from "react";
import type { Client } from "@sdk/client.ts";
import { newPaperCode, paperGroups } from "@sdk/paper.ts";
import { isCurrentCode, reissue } from "@sdk/recovery.ts";
import type { Outcome } from "@sdk/recovery.ts";
import { layOutGroups } from "@sdk/register.ts";
import { brand } from "@brand";
import { failedLine, label, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeReissue1Screen } from "../../nd4/screens/me-reissue-1.gen";
import { MeReissue1ScreenLaptop } from "../../nd4/screens/me-reissue-1-laptop.gen";
import { MeReissue1ScreenTablet } from "../../nd4/screens/me-reissue-1-tablet.gen";
import { MeReissue2Screen } from "../../nd4/screens/me-reissue-2.gen";
import { MeReissue2ScreenLaptop } from "../../nd4/screens/me-reissue-2-laptop.gen";
import { MeReissue2ScreenTablet } from "../../nd4/screens/me-reissue-2-tablet.gen";
import { MeReissue3Screen } from "../../nd4/screens/me-reissue-3.gen";
import { MeReissue3ScreenLaptop } from "../../nd4/screens/me-reissue-3-laptop.gen";
import { MeReissue3ScreenTablet } from "../../nd4/screens/me-reissue-3-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { rememberWrappedLongKey } from "../../vault";
import { ErrorLine, InPane } from "./parts";
import { asPaperText, codeChars, doneReady, groupsAgree, nextReady, notACode, pickPlaces, refusalLine } from "./reissue-logic";
import { CODE_LENGTH } from "./restore-logic";

const GROUP = 4;

export function Reissue({ client, onDone, onBack, onLost }: { client: Client; onDone: () => void; onBack: () => void; onLost: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);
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
  const pick = <T,>(trio: readonly [T, T, T]) => trio[wide === "laptop" ? 2 : wide === "tablet" ? 1 : 0];
  const head = {
    backLabel: label("common.back"), backId: "reissue-back", title: label("reissue.title"),
    // held while the node call is out: leaving then would let the old code die with nothing on screen
    onBack: () => { if (busy) return; if (saveFailed) return onDone(); if (step === 1) return onBack(); setStep(step === 3 ? 2 : 1); setTyped(["", ""]); setError(null); },
  };
  const note = <ErrorLine text={error} />;
  let body;
  if (step === 1) {
    const Screen = pick([MeReissue1Screen, MeReissue1ScreenTablet, MeReissue1ScreenLaptop]);
    const at = Math.min(Math.floor(current.length / GROUP), 3);
    const full = current.length === CODE_LENGTH;
    body = <Screen {...head} lead={say("app.reissue.current_title")} sub={say("app.reissue.current_lead")}
      groups={[0, 1, 2, 3].map((g) => current.slice(g * GROUP, g * GROUP + GROUP))}
      done={[0, 1, 2, 3].map((g) => full || g < at)} now={[0, 1, 2, 3].map((g) => !full && g === at)} next={[0, 1, 2, 3].map((g) => !full && g > at)}
      codeLabel={say("restore.code")} code={current} onCode={(e: ChangeEvent<HTMLInputElement>) => setCurrent(codeChars(e.target.value))}
      onPaste={(e: ClipboardEvent<HTMLInputElement>) => { e.preventDefault(); setCurrent(codeChars(e.clipboardData.getData("text"))); }}
      onKey={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") void check_(); }} busy={busy} invalid={!!error} note={note}
      lostText={say("app.reissue.lost", { name: brand.name })} onLost={onLost}
      goText={busy ? say("web.unlock.asking") : say("app.reissue.next")} goOff={!nextReady(current, busy)} onGo={() => void check_()} />;
  } else if (step === 2) {
    const Screen = pick([MeReissue2Screen, MeReissue2ScreenTablet, MeReissue2ScreenLaptop]);
    body = <Screen {...head} lead={say("app.reissue.write_title")} sub={say("app.reissue.new_sub")} groups={groups}
      stops={say("app.reissue.stops")} later={say(saveFailed ? "app.reissue.save_failed" : "app.reissue.later")} busy={busy}
      goText={say("app.reg.wrote")} goOff={false} onGo={() => { if (saveFailed) return onDone(); setPlaces(pickPlaces()); setTyped(["", ""]); setError(null); setStep(3); }} />;
  } else {
    const Screen = pick([MeReissue3Screen, MeReissue3ScreenTablet, MeReissue3ScreenLaptop]);
    const at = typed[0]!.length < GROUP ? 0 : 1;
    body = <Screen {...head} lead={say("app.reg.check_title")} sub={say("app.reissue.check_sub", { a: places[0], b: places[1] })}
      groupLabel={places.map((n) => say("app.reissue.group", { n }))} typed={typed} now={[at === 0, at === 1]} other={[at !== 0, at !== 1]}
      onType={(i: number) => (e: ChangeEvent<HTMLInputElement>) => write(i, e.target.value)}
      onPasteAt={(i: number) => (e: ClipboardEvent<HTMLInputElement>) => { e.preventDefault(); write(i, e.clipboardData.getData("text")); }}
      onKeyAt={(i: number) => (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") void confirm();
        else if (e.key === "Backspace" && (typed[i] ?? "") === "" && i > 0) { e.preventDefault(); inputs.current[i - 1]?.focus(); }
      }}
      groupRef={(i: number) => (node: HTMLInputElement | null) => { inputs.current[i] = node; }} busy={busy} invalid={!!error}
      hint={say("app.reissue.hint")} note={note}
      goText={busy ? say("web.unlock.asking") : say("app.reissue.check")} goOff={!doneReady(typed, busy)} onGo={() => void confirm()} />;
  }
  return (
    <main className="k-screen nd-screen" data-screen={`reissue-${step}`} data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      {body}
    </main>
  );
}
