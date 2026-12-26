// The composer in the redesign (docs/design/canvas/redesign/src/feed.html: composer, composer-filled, composer-refused, stand-composer). The kind
// (a phrase, lost, found), the words with the letters and the phrase's life, the place, how one is
// going (alone, with friends, party), who hears it (the archive's four circles), how many more live phrases the node takes, and «say it to the yard».
// Saying it and the node's refusals are the platform's (depth/web-platform/phrase.ts); the phrase's life is the core's (depth/core/life.ts
// PHRASE_LIFE_SECONDS). Testids: text, send, refused, counter, composer-back, composer-where, lost-kind-<kind>, mode-<mode>, zone-<m>, live-left.
// A circle of 100 m is the place screen's slider only (as screen 22). `lost`: the notice of a pet lost or found (T-090.8, lost.html composer-lost):
// its three rows (lost-who, lost-signs, lost-seen), the circle, lost-note; its styles are rw-lost.css.
import { useEffect, useState } from "react";
import type { Client, Radius } from "@sdk/client.ts";
import { PHRASE_LIFE_SECONDS } from "@sdk/life.ts";
import { createPhrase, type Mode, type Sent } from "@platform/phrase.ts";
import { PhraseRejected } from "./MyPhrase";
import { failedLine, LANG, label, say } from "../i18n";
import { canPostLost, LOST_KEYS, type LostFields, lostText } from "./lost-logic";
import { storedPlace } from "../place";
import type { Tab } from "../shell/TabBar";
import { ADS_ON, adFor } from "../shell/ads";
import { OfferRefusal } from "./offer-refusal";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { Button, Card, Fill, Foot, Ico, Life, List, nth, Round, Row, RwScreen, Seg, Top } from "../rw";
import { useHowItWorks } from "./feed-parts";
import { radiusText } from "./feed-radius";
import { canSay, dropDraft, keepDraft, keptDraft, lettersLeft, liveLeft, ownPhrases } from "./composer-logic";

const phrase = createPhrase({ say, lang: LANG, ads: ADS_ON });
const MODE_IDS = ["alone", "company", "party"] as const;
const MODE_ICON = { alone: "alone", company: "friends", party: "party" } as const;
/** The archive's four circles (screen 59) and the radius each is. */
const ZONES = { z300: 300, z1000: 1000, z3000: 3000, z10000: 10000 } as const;
const life = (): { h: number; m: number } => ({ h: Math.floor(PHRASE_LIFE_SECONDS / 3600), m: Math.floor((PHRASE_LIFE_SECONDS % 3600) / 60) });
/** The first choice of «Say»: a phrase, or a notice of a thing lost or found. */
const KINDS = [{ value: "phrase", icon: "phrase", key: "app.lost.kind_phrase" }, { value: "lost", icon: "alert", key: "app.lost.kind_lost" }, { value: "stray", icon: "check", key: "app.lost.kind_found" }] as const;

export interface ComposerState {
  text: string; mode: Mode; zone: Radius; limit: number; live: { left: number; of: number } | null; busy: boolean; refused: string | null;
  /** The place's name (the feed's, place.ts), for the yard's line; empty when none is chosen. */
  place?: string;
  /** newdesign4 65: the lost notice's rows, set only on «/write/lost» */
  lost?: LostFields;
  /** 65 «Found» (owner 12.11.2026): the notice is of a pet or thing found, the node's kind "stray" (db/096) */
  stray?: boolean;
}
export interface ComposerActions {
  onText: (text: string) => void; onLost?: (key: keyof LostFields, value: string) => void; onPhrase?: () => void; onStray?: (stray: boolean) => void; onMode: (mode: Mode) => void; onZone: (zone: Radius) => void; onSend: () => void; onBack: () => void;
  onTab?: (tab: Tab) => void;
  /** «Lost», «Found» on the phrase's composer; without it the choice is not drawn. */
  onNotice?: (stray: boolean) => void;
  /** The «where» row: the place screen (App.tsx, the feed's own onPlace). */
  onPlace?: () => void;
}

export function ComposerPane({ state, actions }: { state: ComposerState; actions: ComposerActions }) {
  const { h, m } = life();
  const left = state.live?.left ?? 1;
  const howItWorks = useHowItWorks();
  const refusedLook = state.refused !== null;
  // the words themselves were refused (a link, a phone): the same ones are not sent again; after a pause or a limit they may be
  const wordsRefused = state.refused === say("web.offer.suggested") || state.refused === say("web.offer.plain");
  const underRefusal = refusedLook && <>{wordsRefused && <OfferRefusal ads={ADS_ON} />}<AdBoxScreen ad={adFor("hour-limit")} /></>;
  if (state.lost) {
    const f = state.lost;
    const stray = !!state.stray;
    const seenWord = say(stray ? "app.lost.found_at" : "app.lost.seen"), title = say(stray ? "app.lost.title_found" : "app.lost.title");
    const can = canPostLost(f, seenWord, state.limit) && left > 0;
    return (
      <RwScreen name="composer" title={title} tab="feed" sub onTab={actions.onTab} data-state="lost">
        <Top title={title} onBack={actions.onBack} backIcon="close" backLabel={say("common.back")} backTestid="composer-back" col>
          <Round kind="help" label={say("app.help.label")} onClick={() => howItWorks("lost-help", [say("rw.lost.help_say"), say("app.lost.note")])} data-testid="lost-help-open" />
        </Top>
        <Fill mid col className="rw-lost-mid">
          <Seg inline label={title} value={stray ? "stray" : "lost"} choices={KINDS.map((k) => ({ value: k.value, icon: k.icon, label: say(k.key), testid: `lost-kind-${k.value}` }))}
            onPick={(k) => { if (k === "phrase") actions.onPhrase?.(); else actions.onStray?.(k === "stray"); }} />
          {LOST_KEYS.map((k, i) => (
            <label key={k} className="rw-lost-ask rw-rise" style={nth(i)}>
              <span className="rw-lbl">{k === "seen" ? seenWord : say(`app.lost.${k}`)}</span>
              <input type="text" className="rw-say" value={f[k]} onChange={(e) => actions.onLost?.(k, e.target.value)} placeholder={say(`app.lost.${k}_hint`)} maxLength={state.limit} data-testid={`lost-${k}`} />
            </label>
          ))}
          <div className="rw-stack" data-gap="8">
            <p className="rw-lbl">{say("app.place.far")}</p>
            <Seg<Radius> label={say("app.place.far")} value={state.zone} choices={Object.values(ZONES).map((z) => ({ value: z, label: radiusText(z), testid: `zone-${z}` }))} onPick={actions.onZone} />
          </div>
          {underRefusal}
        </Fill>
        {refusedLook ? <p className="rw-bad rw-col" role="alert" data-testid="lost-note">{state.refused}</p> : <p className="rw-sub rw-lost-line" data-testid="lost-note">{say("app.lost.note")}</p>}
        <Foot col><Button icon="send" wait={state.busy} off={!can} onClick={actions.onSend} data-testid="send">{say("app.compose.send")}</Button></Foot>
      </RwScreen>
    );
  }
  const letters = lettersLeft(state.text, state.limit);
  const canSend = canSay(state.text, state.limit, left) && !wordsRefused;
  return (
    <RwScreen name="composer" title={label("app.compose.title")} tab="feed" sub onTab={actions.onTab} data-state={refusedLook ? "refused" : undefined}>
      <Top title={label("app.compose.title")} onBack={actions.onBack} backIcon="close" backLabel={say("common.back")} backTestid="composer-back" col>
        <Round kind="help" label={say("app.help.label")} onClick={() => howItWorks("composer-help", [say("app.compose.preview_text", { zone: radiusText(state.zone), h, m })])} data-testid="composer-help-open" />
      </Top>
      <Fill mid col className="rw-feed-mid">
        {actions.onNotice && !refusedLook && (
          <Seg inline label={label("app.compose.title")} value="phrase" choices={KINDS.map((k) => ({ value: k.value, icon: k.icon, label: say(k.key), testid: `lost-kind-${k.value}` }))}
            onPick={(k) => { if (k !== "phrase") actions.onNotice?.(k === "stray"); }} />
        )}
        <Card className="rw-feed-write">
          <textarea className="rw-say" value={state.text} onChange={(e) => actions.onText(e.target.value)} placeholder={say("app.compose.your_phrase")} aria-label={say("app.compose.your_phrase")} aria-invalid={wordsRefused || undefined} data-testid="text" />
          <div className="rw-line rw-feed-under"><span className="rw-lbl" data-testid="counter">{`${state.limit - letters} / ${state.limit}`}</span><Life left={1} data-testid="life">{say("app.compose.lives", { h, m })}</Life></div>
        </Card>
        {refusedLook && <Card className="rw-feed-why rw-pop"><span className="rw-feed-face" aria-hidden="true"><Ico name="info" size={24} /></span><p className="rw-h3 rw-grow" role="alert" data-testid="refused">{state.refused}</p></Card>}
        {underRefusal}
        <List>
          <Row icon="place" title={<span data-testid="composer-place">{state.place || say("web.place.none")}</span>} note={`${radiusText(state.zone)} · ${say("app.compose.where_change")}`} go onClick={actions.onPlace} data-testid="composer-where" />
        </List>
        <Seg<Mode> label={say("app.compose.going")} value={state.mode} choices={MODE_IDS.map((id) => ({ value: id, icon: MODE_ICON[id], label: say(`app.compose.mode.${id}`), testid: `mode-${id}` }))} onPick={actions.onMode} />
        <p className="rw-lbl">{say("app.place.far")}</p>
        <Seg<Radius> label={say("app.place.far")} value={state.zone} choices={Object.values(ZONES).map((z) => ({ value: z, label: radiusText(z), testid: `zone-${z}` }))} onPick={actions.onZone} />
        {state.live && !refusedLook && <p className="rw-sub rw-feed-line" data-testid="live-left">{state.live.left > 0 ? say("app.compose.live_left", { n: state.live.left }) : say("app.compose.live_none", { n: state.live.of })}</p>}
        <Foot><Button icon="send" wait={state.busy} disabled={!canSend} onClick={() => { if (canSend && !state.busy) actions.onSend(); }} data-testid="send">{say("app.compose.send")}</Button></Foot>
      </Fill>
    </RwScreen>
  );
}

/** The composer held for the screen: the node's limit, one's own live phrases, the send. */
export function Composer({ client, radius, lost = false, onKind, onSent, onBack, onTab, onPlace }:
  { client: Client; radius: Radius; lost?: boolean; onKind?: (lost: boolean) => void; onSent: (sent: Exclude<Sent, { state: "refused" }>, text: string) => void; onBack: () => void; onTab?: (tab: Tab) => void; onPlace?: () => void }) {
  // the choice of the kind seats this component anew (App.tsx, its key): what was typed comes over with it
  const [draft] = useState(keptDraft);
  useEffect(dropDraft, []);
  const [text, setText] = useState(draft?.text ?? "");
  const [fields, setFields] = useState<LostFields>(draft?.fields ?? { who: "", signs: "", seen: "" });
  const [stray, setStray] = useState(draft?.stray ?? false);
  const [mode, setMode] = useState<Mode>(draft?.mode ?? "alone");
  const [zone, setZone] = useState<Radius>(draft?.zone ?? radius);
  // The node's limit, not a number of our own (GET /limits); until it answers, the contract's 128.
  const [limit, setLimit] = useState(128);
  const [live, setLive] = useState<{ left: number; of: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  // docs/newdesign4 screen 38: the moderator's refusal has its own screen; a refusal of the moment (a pause, a limit) stays a line here
  const [rejected, setRejected] = useState<string | null>(null);
  useEffect(() => {
    client.limits().then((l) => setLimit(l.phrase_length)).catch(() => {});
    client.profile().then((p) => setLive(liveLeft(ownPhrases(p?.phrases)))).catch(() => {});
  }, [client]);
  const turn = (toLost: boolean, found: boolean) => { if (!onKind) return; keepDraft({ text, fields, stray: found, mode, zone }); onKind(toLost); };
  async function send() {
    setBusy(true);
    setRefused(null);
    try {
      const at = storedPlace();
      const said = lost ? lostText(fields, say(stray ? "app.lost.found_at" : "app.lost.seen")) : text.trim();
      const sent = await phrase.sayPhrase(client, { text: said, ...(lost ? { kind: stray ? "stray" as const : "lost" as const } : {}), mode, lat: at.lat, lon: at.lon, radius: zone });
      if (sent.state === "refused") { if (sent.why === say("web.phrase.refused_generic")) setRejected(sent.why); else setRefused(sent.why); }
      else onSent(sent, said);
    } catch (e) {
      setRefused(failedLine(e));
    } finally {
      setBusy(false);
    }
  }
  if (rejected !== null) return <PhraseRejected text={lost ? lostText(fields, say(stray ? "app.lost.found_at" : "app.lost.seen")) : text.trim()} why={rejected} onBack={() => setRejected(null)} onDelete={onBack} onEdit={() => setRejected(null)} />;
  return (
    <ComposerPane state={{ text, mode, zone, limit, live, busy, refused, place: storedPlace().name, ...(lost ? { lost: fields, stray } : {}) }} actions={{
      onLost: (k, v) => { setFields((f) => ({ ...f, [k]: v })); setRefused(null); }, onPhrase: () => turn(false, stray), onStray: (s) => { setStray(s); setRefused(null); },
      onNotice: onKind && ((found) => turn(true, found)),
      onText: (t) => { setText(t); setRefused(null); }, onMode: setMode, onZone: setZone, onSend: () => void send(), onBack, onTab, onPlace,
    }} />
  );
}
