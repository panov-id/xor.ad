// newdesign4 66 `lost-open`: a lost notice open from the feed (nd4/screens/lost-open*.gen.tsx). The node keeps no coordinates
// for a mark (relay/node/src/routes/lost.ts: words only), so the archive's map holds the marks as a list: the author reads
// where and when, a neighbour only when (docs/newdesign4/BACKEND_GAPS 66). «Message the owner» is the feed's «I'm in»;
// «…» takes the notice down by a complaint (POST /feed/:id/complaints); «I saw him here» opens screen 67 (LostSeen.tsx); a sent mark reads the marks again.
import { useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { LostOpenScreen } from "../nd4/screens/lost-open.gen";
import { LostOpenScreenLaptop } from "../nd4/screens/lost-open-laptop.gen";
import { LostOpenScreenTablet } from "../nd4/screens/lost-open-tablet.gen";
import { LostFound } from "./LostFound";
import { LostSeen } from "./LostSeen";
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
  useEffect(() => {
    let live = true;
    client.seenMarks(card.id).then((a) => { if (live && a.status === 200) { const s = seenMarksOf(a.body); setMarks(s.marks); setMine(s.mine); } }).catch(() => {});
    return () => { live = false; };
  }, [client, card.id, round]);
  if (found) return <LostFound marks={marks.length} onBack={onBack} onThanks={onThanks} />;
  if (seeing) return <LostSeen submit={(m) => client.seen(card.id, m)} onBack={() => setSeeing(false)} onDone={() => { setSeeing(false); setRound((r) => r + 1); onSeen?.(); }} />;
  const Gen = wide === "laptop" ? LostOpenScreenLaptop : wide === "tablet" ? LostOpenScreenTablet : LostOpenScreen;
  const m = tileMetres(card, storedPlace());
  const w = m === null ? null : distanceWord(m);
  const list = (
    <ul data-testid="lost-marks" style={{ listStyle: "none", margin: 0, padding: "var(--lost-mark-pad)", display: "flex", flexDirection: "column", gap: `calc(var(--lost-mark-gap) * ${zoom})`, fontSize: `calc(var(--lost-mark-fs) * ${zoom})` }}>
      {marks.length === 0 && <li data-testid="lost-marks-none">{say("app.lost.no_marks")}</li>}
      {marks.map((k) => <li key={k.id} data-testid="lost-mark" style={{ opacity: k.dim ? 0.5 : 1 }}>{[k.where, say(`app.lost.when_${k.when}`)].filter(Boolean).join(" · ")}</li>)}
    </ul>
  );
  return (
    <main className="k-screen nd-screen" data-screen="lost" data-state={mine ? "mine" : "open"} data-width={wide}>
      {wide === "laptop" && <Rail active="feed" />}{wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} menuLabel={say(mine ? "app.lost.found_mark" : "app.lost.take_down")}
        canComplain onMenu={() => { /* the author: «…» marks it found (70); a neighbour: a complaint. Both on a second tap. */ if (!asked) { setAsked(true); setLine(say(mine ? "app.lost.found_ask" : "app.lost.take_down_ask")); return; } setAsked(false); if (mine) { void client.found(card.id).then((a) => { if (a.status === 200) setFound(true); else setLine(say("app.lost.found_failed")); }).catch(() => setLine(say("app.lost.found_failed"))); return; } void client.complainLost(card.id).then((a) => setLine(say(complaintTaken(a.status) ? "app.lost.taken_down" : "app.lost.take_down_failed"))).catch(() => setLine(say("app.lost.take_down_failed"))); }}
        kindText={say("app.lost.kind_lost")} since={line ?? (w ? say(w.key, { n: w.n }) : "")} text={card.text}
        seenText={say("app.lost.seen_n", { n: marks.length })} map={list} zoomIn={say("app.lost.zoom_in")} zoomOut={say("app.lost.zoom_out")}
        onZoomIn={() => setZoom((z) => Math.min(1.5, z + 0.25))} onZoomOut={() => setZoom((z) => Math.max(0.75, z - 0.25))}
        messageLabel={say("app.lost.message")} onMessage={() => { void onLike(card); }} seenHere={say("app.lost.seen_here")} canSee={!mine} onSeen={() => setSeeing(true)} />
    </main>
  );
}
