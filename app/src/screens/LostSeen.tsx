// newdesign4 67 `lost-seen`: «Seen him?» from 66, in the redesign (T-090.8, docs/design/canvas/redesign/src/lost.html lost-seen). A neighbour taps the
// spot on the map (no device location; the node rounds it to 100 m and only the owner sees it), may add words, and says when by one of the node's four
// steps (relay/node/src/routes/lost.ts readMark: a point or where 1..140 graphemes, when now/15m/1h/earlier). The node's refusal (400, 429 «too many
// marks this hour») is said in the place of the question. What the notice's screens share is here too: the «?» and the map's two buttons.
import { useLayoutEffect, useRef, useState } from "react";
import type { Radius } from "@sdk/client.ts";
import { storedPlace } from "../place";
import { type At, CITY_NEAR_M, metres, pinched, pxPerM, toView } from "./me/place-map";
import { PlaceMap } from "./me/Place";
import { say } from "../i18n";
import { Button, Field, Fill, Foot, Ico, Round, RwScreen, Seg, Top } from "../rw";
import { ADS_ON } from "../shell/ads";
import { useHowItWorks } from "./feed-parts";
import { offerKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { SEEN_WHEN, type SeenMarkOut, type SeenWhen, seenMarkOf, seenOutcome } from "./lost-logic";

export const WHERE_MAX = 140;

/** The «?» of a notice's screen: its lines in a sheet. */
export function LostHelp({ lines }: { lines: string[] }) {
  const howItWorks = useHowItWorks();
  return <Round kind="help" label={say("app.help.label")} onClick={() => howItWorks("lost-help", lines)} data-testid="lost-help-open" />;
}

/** «–» and «+»: over a list one after the other, on a map (`map`) one under the other, the larger first. */
export function Zoom({ onIn, onOut, map }: { onIn: () => void; onOut: () => void; map?: boolean }) {
  const more = <button key="in" type="button" className="rw-lost-zoom" aria-label={say("app.lost.zoom_in")} onClick={onIn} data-testid="map-in"><span aria-hidden="true">+</span></button>;
  const less = <button key="out" type="button" className="rw-lost-zoom" aria-label={say("app.lost.zoom_out")} onClick={onOut} data-testid="map-out"><span aria-hidden="true">–</span></button>;
  return <div className="rw-lost-zooms" data-map={map ? "" : undefined}>{map ? [more, less] : [less, more]}</div>;
}

/** The sheet's pin over the map's own (PlaceMap seen-pin): the same point on the same view, so it goes with a drag and a zoom. */
function SeenSpot({ at, radius, point }: { at: At; radius: Radius; point: At }) {
  const own = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const map = own.current?.parentElement;
    if (!map) return;
    const measure = () => setSize({ w: map.clientWidth, h: map.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(map);
    return () => ro.disconnect();
  }, []);
  const [left, top] = toView(point, at, pxPerM(radius, size.w, size.h), size.w, size.h);
  return <span ref={own} className="rw-lost-spot" style={{ left, top }} aria-hidden="true"><span className="rw-lost-halo" /><span className="rw-lost-pin rw-pop"><Ico name="eye" size={26} /></span></span>;
}

/** submit: the signed mark of a seat (client.seen) on 66, the anonymous one (lost-logic markAnonymously) on 69; `alone`: 69, no seat, so no menu. */
export function LostSeen({ submit, onBack, onDone, center, alone }: { submit: (mark: SeenMarkOut) => Promise<{ status: number; body: unknown }>; onBack: () => void; onDone: () => void; center?: { lat: number; lon: number }; alone?: boolean }) {
  const [when, setWhen] = useState<SeenWhen>("15m");
  const [where, setWhere] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const [at, setAt] = useState<{ lat: number; lon: number }>(() => center ?? storedPlace());
  const [radius, setRadius] = useState<Radius>(1000);
  const [point, setPoint] = useState<{ lat: number; lon: number } | null>(null);
  const mark = seenMarkOf(where, when, point);
  const place = storedPlace();
  const town = place.chosen && metres(at, place) < CITY_NEAR_M ? place.name : "";
  const send = () => {
    if (busy || !mark) return;
    setBusy(true);
    setOffer(false);
    void submit(mark).then((a) => {
      const o = seenOutcome(a.status, a.body);
      if (o.ok) { onDone(); return; }
      setBusy(false);
      // a link or a phone in «where»: the words by the ads flag, and the offer button
      const key = offerKey(a, ADS_ON);
      if (key) { setOffer(true); setLine(say(key)); return; }
      setLine(o.reason ? say(o.key, { reason: o.reason }) : say(o.key));
    }).catch(() => { setBusy(false); setLine(say("app.lost.seen_failed")); });
  };
  return (
    <RwScreen name="lost-seen" title={say("app.lost.seen_title")} {...(alone ? {} : { tab: "feed" as const, sub: true })}>
      <Top title={say("app.lost.seen_title")} onBack={onBack} backIcon="close" backLabel={say("common.back")} backTestid="composer-back" col>
        <LostHelp lines={[say("app.lost.seen_where_ask"), say("app.lost.seen_note")]} />
      </Top>
      <Fill col className="rw-lost-mid">
        {line ? <p className="rw-bad" role="alert" data-testid="seen-hint">{line}</p> : <p className="rw-sub" data-testid="seen-hint">{say("app.lost.seen_where_ask")}</p>}
        {offer && line && <OfferRefusal ads={ADS_ON} />}
        <div className="rw-lost-map nd-place-map">
          <PlaceMap testid="seen-map" at={at} radius={radius} onMove={setAt} onRadius={setRadius} onTap={(p) => { setPoint(p); setLine(null); setOffer(false); }} mark={point} />
          {point && <SeenSpot key={`${point.lat} ${point.lon}`} at={at} radius={radius} point={point} />}
          {town && <span className="rw-lost-town"><Ico name="place" size={18} />{town}</span>}
          <Zoom map onIn={() => setRadius((r) => pinched(r, 3))} onOut={() => setRadius((r) => pinched(r, 1 / 3))} />
        </div>
        <div className="rw-lost-when"><Seg label={say("app.lost.seen_title")} value={when} choices={SEEN_WHEN.map((w) => ({ value: w, label: say(`app.lost.when_${w}`), testid: `when-${w}` }))} onPick={setWhen} /></div>
        <Field label={say("app.lost.seen_where_hint")} quiet icon="pen" value={where} onChange={(v) => { setWhere(v); setLine(null); setOffer(false); }} placeholder={say("app.lost.seen_where_hint")} maxLength={WHERE_MAX} data-testid="seen-where" />
        <p className="rw-sub rw-lost-line" data-testid="seen-note">{say("app.lost.seen_note")}</p>
      </Fill>
      <Foot col><Button icon="send" wait={busy} off={!mark} onClick={send} data-testid="send">{say("app.lost.seen_send")}</Button></Foot>
    </RwScreen>
  );
}
