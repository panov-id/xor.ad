// newdesign4 67 `lost-seen`: «Seen him?» from 66. A neighbour taps the spot on the map (no device location; the node rounds it to 100 m
// and only the owner sees it), may add words, and says when by one of the node's four steps (relay/node/src/routes/lost.ts readMark: a
// point or where 1..140 graphemes, when now/15m/1h/earlier). The node's refusal (400, 429 «too many marks this hour») is said under the form.
import { useState } from "react";
import type { Radius } from "@sdk/client.ts";
import { storedPlace } from "../place";
import { pinched } from "./me/place-map";
import { PlaceMap } from "./me/Place";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { LostSeenScreen } from "../nd4/screens/lost-seen.gen";
import { LostSeenScreenLaptop } from "../nd4/screens/lost-seen-laptop.gen";
import { LostSeenScreenTablet } from "../nd4/screens/lost-seen-tablet.gen";
import { Rail, RailTablet } from "../shell/TabBar";
import { ADS_ON } from "../shell/ads";
import { offerKey } from "./offer-line";
import { OfferRefusal } from "./offer-refusal";
import { SEEN_WHEN, type SeenMarkOut, type SeenWhen, seenMarkOf, seenOutcome } from "./lost-logic";

export const WHERE_MAX = 140;

/** submit: the signed mark of a seat (client.seen) on 66, the anonymous one (lost-logic markAnonymously) on 69. */
export function LostSeen({ submit, onBack, onDone, center }: { submit: (mark: SeenMarkOut) => Promise<{ status: number; body: unknown }>; onBack: () => void; onDone: () => void; center?: { lat: number; lon: number } }) {
  const wide = useDrawing();
  const [when, setWhen] = useState<SeenWhen>("15m");
  const [where, setWhere] = useState("");
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [offer, setOffer] = useState(false);
  const [at, setAt] = useState<{ lat: number; lon: number }>(() => center ?? storedPlace());
  const [radius, setRadius] = useState<Radius>(1000);
  const [point, setPoint] = useState<{ lat: number; lon: number } | null>(null);
  const mark = seenMarkOf(where, when, point);
  const Gen = wide === "laptop" ? LostSeenScreenLaptop : wide === "tablet" ? LostSeenScreenTablet : LostSeenScreen;
  // the generated screen names the steps now, m15, h1, earlier (a JSX member needs a name); the node's are now, 15m, 1h, earlier
  const KEY = { now: "now", "15m": "m15", "1h": "h1", earlier: "earlier" } as const;
  const rec = <T,>(f: (w: SeenWhen) => T) => Object.fromEntries(SEEN_WHEN.map((w) => [KEY[w], f(w)])) as Record<(typeof KEY)[SeenWhen], T>;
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
    <main className="k-screen nd-screen" data-screen="lost-seen" data-width={wide}>
      {wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.lost.seen_title")} hintText={line ?? say("app.lost.seen_where_ask")}
        map={<PlaceMap testid="seen-map" at={at} radius={radius} onMove={setAt} onRadius={setRadius} onTap={(p) => { setPoint(p); setLine(null); setOffer(false); }} mark={point} />}
        zoomIn={say("app.lost.zoom_in")} zoomOut={say("app.lost.zoom_out")} onZoomIn={() => setRadius((r) => pinched(r, 3))} onZoomOut={() => setRadius((r) => pinched(r, 1 / 3))}
        whenLabel={rec((w) => say(`app.lost.when_${w}`))} whenOn={rec((w) => w === when)} whenOff={rec((w) => w !== when)} onWhen={rec((w) => () => setWhen(w))}
        where={where} whereHint={say("app.lost.seen_where_hint")} onWhere={(e) => { setWhere(e.target.value); setLine(null); setOffer(false); }} max={WHERE_MAX}
        note={say("app.lost.seen_note")} sendText={say("app.lost.seen_send")} busy={busy} canSend={mark !== null} onSend={send} />
      {offer && line && <OfferRefusal ads={ADS_ON} />}
    </main>
  );
}
