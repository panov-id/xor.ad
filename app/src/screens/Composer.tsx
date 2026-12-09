// docs/newdesign4 screens 59 `composer` and 60 `composer-refused`: the archive's markup as is (nd4/screens/composer*.gen.tsx, made by
// scripts/design/nd4-extract.py from scripts/design/nd4-families/nearby.py); this file gives the data. The phrase's life, the letters, how one is
// going (alone, with friends, party), who hears it (the archive's four circles), how many more live phrases the node takes, and «say it to the yard».
// Saying it and the node's refusals are the platform's (depth/web-platform/phrase.ts); the phrase's life is the core's (depth/core/life.ts
// PHRASE_LIFE_SECONDS). Testids: text, send, refused, counter, composer-back, composer-where, mode-<mode>, zone-<m>, live-left.
// A circle of 100 m is the place screen's slider only (as screen 22).
import { useEffect, useState } from "react";
import type { Client, Radius } from "@sdk/client.ts";
import { PHRASE_LIFE_SECONDS } from "@sdk/life.ts";
import { createPhrase, type Mode, type Sent } from "@platform/phrase.ts";
import { PhraseRejected } from "./MyPhrase";
import { failedLine, LANG, label, say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { ComposerScreen } from "../nd4/screens/composer.gen";
import { ComposerScreenLaptop } from "../nd4/screens/composer-laptop.gen";
import { ComposerScreenTablet } from "../nd4/screens/composer-tablet.gen";
import { ComposerRefusedScreen } from "../nd4/screens/composer-refused.gen";
import { ComposerRefusedScreenLaptop } from "../nd4/screens/composer-refused-laptop.gen";
import { ComposerRefusedScreenTablet } from "../nd4/screens/composer-refused-tablet.gen";
import { LostComposeScreen } from "../nd4/screens/lost-compose.gen";
import { LostComposeScreenLaptop } from "../nd4/screens/lost-compose-laptop.gen";
import { LostComposeScreenTablet } from "../nd4/screens/lost-compose-tablet.gen";
import { canPostLost, LOST_KEYS, type LostFields, lostText } from "./lost-logic";
import { FEED_TILE_FS } from "../nd4/screens/feed-tile.gen";
import { storedPlace } from "../place";
import { Rail, RailTablet, type Tab } from "../shell/TabBar";
import { ADS_ON, adFor } from "../shell/ads";
import { OfferRefusal } from "./offer-refusal";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { radiusText } from "./feed-radius";
import { canSay, lettersLeft, liveLeft, ownPhrases } from "./composer-logic";
import { textSize } from "./feed-logic";

const phrase = createPhrase({ say, lang: LANG, ads: ADS_ON });
const MODE_IDS = ["alone", "company", "party"] as const;
/** The archive's four circles (screen 59) and the radius each is. */
const ZONES = { z300: 300, z1000: 1000, z3000: 3000, z10000: 10000 } as const;
const life = (): { h: number; m: number } => ({ h: Math.floor(PHRASE_LIFE_SECONDS / 3600), m: Math.floor((PHRASE_LIFE_SECONDS % 3600) / 60) });
/** A short phrase keeps the archive's own size (screen 59); a longer one takes the feed tile's smaller sizes so it fits the card. */
const sizeOf = (text: string): string | undefined => { const s = textSize(text); return s === "l" ? undefined : FEED_TILE_FS[s]; };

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
  /** The «where» row: the place screen (App.tsx, the feed's own onPlace). */
  onPlace?: () => void;
}

export function ComposerPane({ state, actions }: { state: ComposerState; actions: ComposerActions }) {
  const { h, m } = life();
  const left = state.live?.left ?? 1;
  const wide = useDrawing();
  const letters = lettersLeft(state.text, state.limit);
  const common = {
    backLabel: say("common.back"), onBack: actions.onBack, title: label("app.compose.title"), text: state.text, fs: sizeOf(state.text), size: textSize(state.text),
    onText: (e: { target: { value: string } }) => actions.onText(e.target.value), hint: say("app.compose.your_phrase"),
    count: `${state.limit - letters} / ${state.limit}`, lifeText: say("app.compose.lives", { h, m }),
  };
  const canSend = canSay(state.text, state.limit, left);
  const refusedLook = state.refused !== null;
  const Rails = (<>{wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}</>);
  if (refusedLook) {
    const Screen = wide === "laptop" ? ComposerRefusedScreenLaptop : wide === "tablet" ? ComposerRefusedScreenTablet : ComposerRefusedScreen;
    return (
      <main className="k-screen nd-screen" data-screen="composer" data-state="refused" data-width={wide}>
        {Rails}
        <Screen {...common} why={state.refused!} sendText={say("app.compose.send")} busy={state.busy} onSend={() => { if (canSend && !state.busy) actions.onSend(); }} />
        {(state.refused === say("web.offer.suggested") || state.refused === say("web.offer.plain")) && <OfferRefusal ads={ADS_ON} />}
        <AdBoxScreen ad={adFor("hour-limit")} />
      </main>
    );
  }
  if (state.lost) {
    const Lost = wide === "laptop" ? LostComposeScreenLaptop : wide === "tablet" ? LostComposeScreenTablet : LostComposeScreen;
    const f = state.lost;
    const by = <T,>(g: (k: keyof LostFields) => T) => Object.fromEntries(LOST_KEYS.map((k) => [k, g(k)])) as Record<keyof LostFields, T>;
    const zoneOf = <T,>(g: (id: keyof typeof ZONES) => T) => Object.fromEntries((Object.keys(ZONES) as Array<keyof typeof ZONES>).map((id) => [id, g(id)])) as Record<keyof typeof ZONES, T>;
    const stray = !!state.stray;
    const seenWord = say(stray ? "app.lost.found_at" : "app.lost.seen");
    const can = canPostLost(f, seenWord, state.limit) && left > 0;
    return (
      <main className="k-screen nd-screen" data-screen="composer" data-state="lost" data-width={wide}>
        {Rails}
        <Lost backLabel={say("common.back")} onBack={actions.onBack} title={say(stray ? "app.lost.title_found" : "app.lost.title")} phraseText={say("app.lost.kind_phrase")} lostText={say("app.lost.kind_lost")}
          foundText={say("app.lost.kind_found")} Lost={!stray} notLost={stray} Stray={stray} notStray={!stray}
          onLost={() => actions.onStray?.(false)} onStray={() => actions.onStray?.(true)}
          onPhrase={() => actions.onPhrase?.()} label={by((k) => say(stray && k === "seen" ? "app.lost.found_at" : `app.lost.${k}`))} hint={by((k) => say(`app.lost.${k}_hint`))} value={f}
          onField={by((k) => (e: { target: { value: string } }) => actions.onLost?.(k, e.target.value))} max={state.limit} farText={say("app.place.far")}
          zoneLabel={zoneOf((id) => radiusText(ZONES[id]))} zoneOn={zoneOf((id) => state.zone === ZONES[id])} zoneOff={zoneOf((id) => state.zone !== ZONES[id])} onZone={zoneOf((id) => () => actions.onZone(ZONES[id]))}
          note={state.refused ?? say("app.lost.note")} sendText={say("app.compose.send")} busy={state.busy} canSend={can} onSend={() => { if (can && !state.busy) actions.onSend(); }} />
      </main>
    );
  }
  const Screen = wide === "laptop" ? ComposerScreenLaptop : wide === "tablet" ? ComposerScreenTablet : ComposerScreen;
  const modeOf = <T,>(f: (id: (typeof MODE_IDS)[number]) => T) => Object.fromEntries(MODE_IDS.map((id) => [id, f(id)])) as Record<(typeof MODE_IDS)[number], T>;
  const zoneOf = <T,>(f: (id: keyof typeof ZONES) => T) => Object.fromEntries((Object.keys(ZONES) as Array<keyof typeof ZONES>).map((id) => [id, f(id)])) as Record<keyof typeof ZONES, T>;
  return (
    <main className="k-screen nd-screen" data-screen="composer" data-width={wide}>
      {Rails}
      <Screen {...common} place={state.place || say("web.place.none")} placeSub={`${radiusText(state.zone)} · ${say("app.compose.where_change")}`} onWhere={actions.onPlace}
        modeLabel={modeOf((id) => say(`app.compose.mode.${id}`))} modeOn={modeOf((id) => state.mode === id)} modeOff={modeOf((id) => state.mode !== id)} onMode={modeOf((id) => () => actions.onMode(id))}
        farText={say("app.place.far")}
        zoneLabel={zoneOf((id) => radiusText(ZONES[id]))} zoneOn={zoneOf((id) => state.zone === ZONES[id])} zoneOff={zoneOf((id) => state.zone !== ZONES[id])} onZone={zoneOf((id) => () => actions.onZone(ZONES[id]))}
        note={state.live ? (state.live.left > 0 ? say("app.compose.live_left", { n: state.live.left }) : say("app.compose.live_none", { n: state.live.of })) : ""}
        sendText={say("app.compose.send")} busy={state.busy} canSend={canSend} onSend={() => { if (canSend && !state.busy) actions.onSend(); }} />
    </main>
  );
}

/** The composer held for the screen: the node's limit, one's own live phrases, the send. */
export function Composer({ client, radius, lost = false, onKind, onSent, onBack, onTab, onPlace }:
  { client: Client; radius: Radius; lost?: boolean; onKind?: (lost: boolean) => void; onSent: (sent: Exclude<Sent, { state: "refused" }>, text: string) => void; onBack: () => void; onTab?: (tab: Tab) => void; onPlace?: () => void }) {
  const [text, setText] = useState("");
  const [fields, setFields] = useState<LostFields>({ who: "", signs: "", seen: "" });
  const [stray, setStray] = useState(false);
  const [mode, setMode] = useState<Mode>("alone");
  const [zone, setZone] = useState<Radius>(radius);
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
      onLost: (k, v) => { setFields((f) => ({ ...f, [k]: v })); setRefused(null); }, onPhrase: () => onKind?.(false), onStray: (s) => { setStray(s); setRefused(null); },
      onText: (t) => { setText(t); setRefused(null); }, onMode: setMode, onZone: setZone, onSend: () => void send(), onBack, onTab, onPlace,
    }} />
  );
}
