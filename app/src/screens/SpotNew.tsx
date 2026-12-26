// newdesign4 71 `spot-new`: the organiser names a spot and picks closed, the code's kind, the hours and the cap (spot-logic SpotForm), in the
// redesign (T-090.9, docs/design/canvas/redesign/src/spots.html spot-new, spot-new-filled).
// «Make the code» hands the node's body (spotBody) to `create`; the shell gives it the signed POST /spots. Its answer is the caller's.
import { useState } from "react";
import { label, say } from "../i18n";
import { Button, Fill, Foot, Notice, nth, Row, RwScreen, Seg, Top } from "../rw";
import { ADS_ON } from "../shell/ads";
import { OfferRefused, type OfferKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { canMakeSpot, SPOT_FORM_START, SPOT_HOURS, SPOT_NAME_MAX, type SpotCap, spotBody, type SpotForm, type SpotKind, type SpotTerm } from "./spot-logic";
import { clock, HowSpots, SpotHelp, SpotWillShow } from "./spot-parts";

const KINDS: SpotKind[] = ["live", "paper"];
const TERMS: SpotTerm[] = ["h2", "h6", "h12", "h24"];
const CAPS: SpotCap[] = ["c50", "c300", "none"];
const capWord = (k: SpotCap) => ({ c50: "50", c300: "300", none: say("app.spot_new.cap_none") })[k];

export function SpotNew({ onBack, create }: { onBack: () => void; create: (body: ReturnType<typeof spotBody>, kind: SpotKind) => Promise<void> }) {
  const [f, setF] = useState<SpotForm>(SPOT_FORM_START);
  const [busy, setBusy] = useState(false);
  const set = (part: Partial<SpotForm>) => setF((o) => ({ ...o, ...part }));
  const ok = canMakeSpot(f);
  const [failed, setFailed] = useState(false);
  const [offer, setOffer] = useState<OfferKey | null>(null);
  const make = () => {
    if (busy || !ok) return;
    setBusy(true);
    // a refused spot (409 three live, 422 name, 429, 503) is said on the screen, not lost in the console (review-panel 09.11)
    setFailed(false);
    setOffer(null);
    // a link or a phone in the name: the shell throws OfferRefused with the words' key, the page says them and offers the cabinet
    create(spotBody(f), f.kind).catch((e) => { if (e instanceof OfferRefused) setOffer(e.key); else setFailed(true); }).finally(() => setBusy(false));
  };
  const kindHead = label("app.spot_new.kind"), termHead = label("app.spot_new.term"), capHead = label("app.spot_new.cap");
  return (
    <RwScreen name="spot-new" title={say("app.spot_new.title")} tab="feed" sub asideLabel={ok ? say("rw.spots.will_see") : kindHead}
      aside={ok ? <SpotWillShow name={f.name.trim()} till={clock(Date.now() / 1000 + SPOT_HOURS[f.term] * 3600)} kind={say(`app.spot_new.kind_${f.kind}`)} term={say(`app.spot_new.term_${f.term}`)} cap={capWord(f.cap)} />
        : <><h2 className="rw-h2">{kindHead}</h2><HowSpots /><p className="rw-sub rw-spots-foot-note">{say("app.spot_mine.note")}</p></>}>
      <Top title={say("app.spot_new.title")} onBack={onBack} backIcon="close" backLabel={say("common.back")} backTestid="composer-back" col><SpotHelp /></Top>
      <Fill mid col className="rw-spots-form">
        <p className="rw-sub" data-testid="spot-new-lead">{say("app.spot_new.lead")}</p>
        <label className="rw-fld rw-spots-name rw-rise">
          <span className="rw-lbl">{say("app.spot_new.name")}</span>
          <input type="text" value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder={say("app.spot_new.name_hint")} maxLength={SPOT_NAME_MAX} data-testid="spot-name" />
        </label>
        <Row card className="rw-spots-switch rw-rise" style={nth(1)} icon="lock" title={say("app.spot_new.closed")} note={<span data-testid="spot-closed-note">{say("app.spot_new.closed_note")}</span>}
          on={f.closed} onClick={() => set({ closed: !f.closed })} data-testid="spot-closed" />
        <div className="rw-spots-opts rw-rise" style={nth(2)}>
          <p className="rw-lbl">{kindHead}</p>
          <Seg label={kindHead} value={f.kind} onPick={(k) => set({ kind: k })} choices={KINDS.map((k) => ({ value: k, label: say(`app.spot_new.kind_${k}`), testid: `spot-kind-${k}` }))} />
          <p className="rw-sub" data-testid="spot-kind-note">{say("app.spot_new.kind_note")}</p>
        </div>
        <div className="rw-spots-opts rw-rise" style={nth(3)}>
          <p className="rw-lbl">{termHead}</p>
          <Seg label={termHead} value={f.term} onPick={(k) => set({ term: k })} choices={TERMS.map((k) => ({ value: k, label: say(`app.spot_new.term_${k}`), testid: `spot-hours-${k}` }))} />
        </div>
        <div className="rw-spots-opts rw-rise" style={nth(4)}>
          <p className="rw-lbl">{capHead}</p>
          <Seg label={capHead} value={f.cap} onPick={(k) => set({ cap: k })} choices={CAPS.map((k) => ({ value: k, label: capWord(k), testid: `spot-cap-${k}` }))} />
        </div>
        {offer && <><Notice role="alert" data-testid="error">{say(offer)}</Notice><OfferRefusal ads={ADS_ON} /></>}
      </Fill>
      <Foot col className="rw-spots-one"><Button icon="qr" wait={busy} off={!ok} onClick={make} data-testid="spot-make">{failed ? say("app.spot_new.failed") : say("app.spot_new.make")}</Button></Foot>
    </RwScreen>
  );
}
