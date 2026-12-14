// newdesign4 71 `spot-new`: the organiser names a spot and picks closed, the code's kind, the hours and the cap (spot-logic SpotForm).
// «Make the code» hands the node's body (spotBody) to `create`; the shell gives it the signed POST /spots. Its answer is the caller's.
import { type ChangeEvent, useState } from "react";
import { say } from "../i18n";
import { ADS_ON } from "../shell/ads";
import { RailTablet } from "../shell/TabBar";
import { OfferRefused, type OfferKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { useDrawing } from "../nd4/drawing";
import { SpotNewScreen } from "../nd4/screens/spot-new.gen";
import { SpotNewScreenLaptop } from "../nd4/screens/spot-new-laptop.gen";
import { SpotNewScreenTablet } from "../nd4/screens/spot-new-tablet.gen";
import { canMakeSpot, SPOT_FORM_START, SPOT_NAME_MAX, type SpotCap, spotBody, type SpotForm, type SpotKind, type SpotTerm } from "./spot-logic";

const KINDS: SpotKind[] = ["live", "paper"];
const TERMS: SpotTerm[] = ["h2", "h6", "h12", "h24"];
const CAPS: SpotCap[] = ["c50", "c300", "none"];
const each = <K extends string, V>(keys: K[], f: (k: K) => V) => Object.fromEntries(keys.map((k) => [k, f(k)])) as Record<K, V>;

export function SpotNew({ onBack, create }: { onBack: () => void; create: (body: ReturnType<typeof spotBody>, kind: SpotKind) => Promise<void> }) {
  const wide = useDrawing();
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
  const Gen = wide === "laptop" ? SpotNewScreenLaptop : wide === "tablet" ? SpotNewScreenTablet : SpotNewScreen;
  return (
    <main className="k-screen nd-screen" data-screen="spot-new" data-width={wide}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.spot_new.title")} lead={say("app.spot_new.lead")}
        nameLabel={say("app.spot_new.name")} name={f.name} nameHint={say("app.spot_new.name_hint")} nameMax={SPOT_NAME_MAX}
        onName={(e: ChangeEvent<HTMLInputElement>) => set({ name: e.target.value })}
        closedTitle={say("app.spot_new.closed")} closedNote={say("app.spot_new.closed_note")} closedOn={f.closed} closedOff={!f.closed} onClosed={() => set({ closed: !f.closed })}
        kindHead={say("app.spot_new.kind")} kindNote={say("app.spot_new.kind_note")} termHead={say("app.spot_new.term")} capHead={say("app.spot_new.cap")}
        kindLabel={each(KINDS, (k) => say(`app.spot_new.kind_${k}`))} kindOn={each(KINDS, (k) => f.kind === k)} kindOff={each(KINDS, (k) => f.kind !== k)} on_kind={each(KINDS, (k) => () => set({ kind: k }))}
        termLabel={each(TERMS, (k) => say(`app.spot_new.term_${k}`))} termOn={each(TERMS, (k) => f.term === k)} termOff={each(TERMS, (k) => f.term !== k)} on_term={each(TERMS, (k) => () => set({ term: k }))}
        capLabel={{ c50: "50", c300: "300", none: say("app.spot_new.cap_none") }} capOn={each(CAPS, (k) => f.cap === k)} capOff={each(CAPS, (k) => f.cap !== k)} on_cap={each(CAPS, (k) => () => set({ cap: k }))}
        makeText={failed ? say("app.spot_new.failed") : say("app.spot_new.make")} busy={busy} canMake={ok} onMake={make} />
      {offer && <><p className="k-note" data-tone="error" role="alert" data-testid="error">{say(offer)}</p><OfferRefusal ads={ADS_ON} /></>}
    </main>
  );
}
