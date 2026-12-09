// newdesign4 66 `lost-open`: a lost notice open from the feed (nd4/screens/lost-open*.gen.tsx). A mark may carry a point set by
// hand, rounded to 100 m by the node before it is stored (relay/node/src/routes/lost.ts readMark, db/100; owner 07.12, T-045):
// the author sees the points as dots on the notice's map and reads where and when; a neighbour only when, no point. «Message the owner» is the feed's «I'm in»;
// «…» takes the notice down by a complaint (POST /feed/:id/complaints); «I saw him here» opens screen 67 (LostSeen.tsx); a sent mark reads the marks again.
import { useEffect, useState } from "react";
import type { Client, Radius } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { LostOpenScreen } from "../nd4/screens/lost-open.gen";
import { LostOpenScreenLaptop } from "../nd4/screens/lost-open-laptop.gen";
import { LostOpenScreenTablet } from "../nd4/screens/lost-open-tablet.gen";
import { LostFound } from "./LostFound";
import { LostSeen } from "./LostSeen";
import { PlaceMap } from "./me/Place";
import { storedPlace } from "../place";
import { Rail, RailTablet } from "../shell/TabBar";
import { type FeedCard, type LikeOutcome, tileMetres } from "./feed-logic";
import { complaintTaken, type SeenMark, seenMarksOf } from "./lost-logic";
import { distanceWord } from "./talks/talks-logic";

export function LostOpen({ client, card, onBack, onLike, onSeen, onThanks }: {
  client: Client; card: FeedCard; onBack: () => void; onLike: (card: FeedCard) => Promise<LikeOutcome>; onSeen?: () => void; onThanks?: () => void;
}) {
  const wide = useDrawing();
  const [marks, setMarks] = useState<SeenMark[]>([]);
  const [mine, setMine] = useState(false);
  const [found, setFound] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [seeing, setSeeing] = useState(false);
  const [round, setRound] = useState(0);
  const [asked, setAsked] = useState(false);
  const [at, setAt] = useState<{ lat: number; lon: number } | null>(() => (typeof card.lat === "number" && typeof card.lon === "number" ? { lat: card.lat, lon: card.lon } : null));
  const [radius, setRadius] = useState<Radius>(1000);
  useEffect(() => {
    let live = true;
    client.seenMarks(card.id).then((a) => { if (live && a.status === 200) { const s = seenMarksOf(a.body); setMarks(s.marks); setMine(s.mine); } }).catch(() => {});
    return () => { live = false; };
  }, [client, card.id, round]);
  if (found) return <LostFound marks={marks.length} onBack={onBack} onThanks={onThanks} />;
  if (seeing) return <LostSeen submit={(m) => client.seen(card.id, m)} center={typeof card.lat === "number" && typeof card.lon === "number" ? { lat: card.lat, lon: card.lon } : undefined} onBack={() => setSeeing(false)} onDone={() => { setSeeing(false); setRound((r) => r + 1); onSeen?.(); }} />;
  const Gen = wide === "laptop" ? LostOpenScreenLaptop : wide === "tablet" ? LostOpenScreenTablet : LostOpenScreen;
  const m = tileMetres(card, storedPlace());
  const w = m === null ? null : distanceWord(m);
  const list = (
    <ul data-testid="lost-marks" style={{ listStyle: "none", margin: 0, padding: "var(--lost-mark-pad)", display: "flex", flexDirection: "column", gap: `calc(var(--lost-mark-gap) * ${zoom})`, fontSize: `calc(var(--lost-mark-fs) * ${zoom})` }}>
      {marks.length === 0 && <li data-testid="lost-marks-none">{say("app.lost.no_marks")}</li>}
      {marks.map((k) => <li key={k.id} data-testid="lost-mark" style={{ opacity: k.dim ? 0.5 : 1 }}>{[k.where, say(`app.lost.when_${k.when}`)].filter(Boolean).join(" · ")}</li>)}
    </ul>
  );
  // the owner's marks with a point are dots on the notice's map; the node gives a point to the owner only (viewMark), a neighbour's marks have none
  const dots = marks.flatMap((k) => (k.point ? [k.point] : []));
  const withMap = (
    <>
      {at && mine && dots.length > 0 && <PlaceMap testid="seen-dots-map" at={at} radius={radius} onMove={setAt} onRadius={setRadius} dots={mine ? dots : undefined} />}
      {list}
    </>
  );
  return (
    <main className="k-screen nd-screen" data-screen="lost" data-state={mine ? "mine" : "open"} data-width={wide}>
      {wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} menuLabel={say(mine ? "app.lost.found_mark" : "app.lost.take_down")}
        canComplain onMenu={() => { /* the author: «…» marks it found (70); a neighbour: a complaint. Both on a second tap. */ if (!asked) { setAsked(true); setLine(say(mine ? "app.lost.found_ask" : "app.lost.take_down_ask")); return; } setAsked(false); if (mine) { void client.found(card.id).then((a) => { if (a.status === 200) setFound(true); else setLine(say("app.lost.found_failed")); }).catch(() => setLine(say("app.lost.found_failed"))); return; } void client.complainLost(card.id).then((a) => setLine(say(complaintTaken(a.status) ? "app.lost.taken_down" : "app.lost.take_down_failed"))).catch(() => setLine(say("app.lost.take_down_failed"))); }}
        kindText={say("app.lost.kind_lost")} since={line ?? (w ? say(w.key, { n: w.n }) : "")} text={card.text}
        seenText={say("app.lost.seen_n", { n: marks.length })} map={withMap} zoomIn={say("app.lost.zoom_in")} zoomOut={say("app.lost.zoom_out")}
        onZoomIn={() => setZoom((z) => Math.min(1.5, z + 0.25))} onZoomOut={() => setZoom((z) => Math.max(0.75, z - 0.25))}
        messageLabel={say("app.lost.message")} onMessage={() => { void onLike(card); }} seenHere={say("app.lost.seen_here")} canSee={!mine} onSeen={() => setSeeing(true)} />
    </main>
  );
}
