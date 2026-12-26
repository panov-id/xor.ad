// newdesign4 66 `lost-open`: a lost notice open from the feed, in the redesign (T-090.8, docs/design/canvas/redesign/src/lost.html lost-open,
// lost-open-mine). A mark may carry a point set by hand, rounded to 100 m by the node before it is stored (relay/node/src/routes/lost.ts readMark,
// db/100; owner 07.12, T-045): the author sees the points as dots on the notice's map and reads where and when; a neighbour only when, no point.
// «Message the owner» is the feed's «I'm in»; «…» takes the notice down by a complaint (POST /feed/:id/complaints), the author's marks it found, as
// the button below does; «I saw him here» opens screen 67 (LostSeen.tsx); a sent mark reads the marks again.
import { type CSSProperties, useEffect, useState } from "react";
import type { Client, Radius } from "@sdk/client.ts";
import { say } from "../i18n";
import { Badge, Button, Card, Fill, Foot, Ico, nth, Notice, Round, RwScreen, Say, Top } from "../rw";
import { LostFound } from "./LostFound";
import { LostHelp, LostSeen, Zoom } from "./LostSeen";
import { PlaceMap } from "./me/Place";
import { pinched } from "./me/place-map";
import { storedPlace } from "../place";
import { type FeedCard, type LikeOutcome, tileMetres } from "./feed-logic";
import { complaintTaken, type SeenMark, seenMarksOf } from "./lost-logic";
import { goSpot } from "./spot-parts";
import { distanceWord } from "./talks/talks-logic";

export function LostOpen({ client, card, onBack, onLike, onSeen, onThanks }: {
  client: Client; card: FeedCard; onBack: () => void; onLike: (card: FeedCard) => Promise<LikeOutcome>; onSeen?: () => void; onThanks?: () => void;
}) {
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
  if (found) return <LostFound marks={marks.length} text={card.text} onBack={onBack} onThanks={onThanks} />;
  if (seeing) return <LostSeen submit={(m) => client.seen(card.id, m)} center={typeof card.lat === "number" && typeof card.lon === "number" ? { lat: card.lat, lon: card.lon } : undefined} onBack={() => setSeeing(false)} onDone={() => { setSeeing(false); setRound((r) => r + 1); onSeen?.(); }} />;
  const m = tileMetres(card, storedPlace());
  const w = m === null ? null : distanceWord(m);
  // the author: «…» and the button below mark it found (70); a neighbour: «…» is a complaint. All on a second tap.
  const menu = () => {
    if (!asked) { setAsked(true); setLine(say(mine ? "app.lost.found_ask" : "app.lost.take_down_ask")); return; }
    setAsked(false);
    if (mine) { void client.found(card.id).then((a) => { if (a.status === 200) setFound(true); else setLine(say("app.lost.found_failed")); }).catch(() => setLine(say("app.lost.found_failed"))); return; } void client.complainLost(card.id).then((a) => setLine(say(complaintTaken(a.status) ? "app.lost.taken_down" : "app.lost.take_down_failed"))).catch(() => setLine(say("app.lost.take_down_failed")));
  };
  // the owner's marks with a point are dots on the notice's map; the node gives a point to the owner only (viewMark), a neighbour's marks have none
  const dots = marks.flatMap((k) => (k.point ? [k.point] : []));
  const map = at && mine && dots.length > 0;
  const title = say(card.kind === "stray" ? "app.lost.title_found" : "app.lost.title");
  return (
    <RwScreen name="lost" title={title} data-state={mine ? "mine" : "open"} tab="feed" sub>
      <Top onBack={onBack} backLabel={say("common.back")} backTestid="composer-back" col>
        <LostHelp lines={[say(mine ? "rw.spots.marks_owner" : "app.lost.seen_note"), say("app.lost.note")]} />
        {mine && <Round icon="paper" label={say("app.flyer.title")} onClick={() => goSpot({ at: "flyer", id: card.id, text: card.text })} data-testid="lost-flyer" />}
        <Round icon="more" label={say(mine ? "app.lost.found_mark" : "app.lost.take_down")} onClick={menu} data-testid="lost-menu" />
      </Top>
      <Fill mid col className="rw-lost-mid">
        <h1 className="sr-only">{title}</h1>
        <Card className="rw-lost-notice rw-rise">
          <div className="rw-line"><Badge icon="alert">{say("app.lost.kind_lost")}</Badge><span className="rw-lbl rw-end" data-testid="lost-since">{w ? say(w.key, { n: w.n }) : ""}</span></div>
          <Say data-testid="lost-text">{card.text}</Say>
        </Card>
        {line && <Notice data-testid="lost-line">{line}</Notice>}
        {map && (
          <div className="rw-lost-map nd-place-map rw-rise" data-own="" style={nth(1)}>
            <PlaceMap testid="seen-dots-map" at={at} radius={radius} onMove={setAt} onRadius={setRadius} dots={mine ? dots : undefined} />
            <Zoom map onIn={() => setRadius((r) => pinched(r, 3))} onOut={() => setRadius((r) => pinched(r, 1 / 3))} />
          </div>
        )}
        <div className="rw-list rw-lost-marks rw-rise" style={{ ...nth(map ? 2 : 1), "--zoom": zoom } as CSSProperties}>
          <div className="rw-line rw-lost-marks-head">
            <h2 className="rw-h3 rw-grow" data-testid="lost-seen-count">{say("app.lost.seen_n", { n: marks.length })}</h2>
            {!map && <Zoom onIn={() => setZoom((z) => Math.min(1.5, z + 0.25))} onOut={() => setZoom((z) => Math.max(0.75, z - 0.25))} />}
          </div>
          <ul className="rw-lost-rows" data-testid="lost-marks">
            {marks.length === 0 && <li className="rw-row" data-testid="lost-marks-none">{say("app.lost.no_marks")}</li>}
            {marks.map((k) => {
              const ago = say(`app.lost.when_${k.when}`);
              return <li key={k.id} className="rw-row" data-dim={k.dim ? "" : undefined} data-testid="lost-mark"><Ico name={mine ? "place" : "eye"} size={24} /><span className="rw-grow">{k.where ? <>{k.where}<small>{ago}</small></> : ago}</span></li>;
            })}
          </ul>
        </div>
      </Fill>
      {mine ? (
        <Foot col><Button icon="check" onClick={menu} data-testid="lost-found-mark">{say("app.lost.found_mark")}</Button></Foot>
      ) : (
        <Foot col className="rw-lost-duo">
          <Button kind="soft" icon="talks" onClick={() => { void onLike(card); }} data-testid="lost-message">{say("app.lost.message")}</Button>
          <Button icon="eye" onClick={() => setSeeing(true)} data-testid="lost-seen-here">{say("app.lost.seen_here")}</Button>
        </Foot>
      )}
    </RwScreen>
  );
}
