// newdesign4 75 `spot-feed`: a spot from inside (spot-feed.gen.tsx, the phone's markup at every width for now, BACKEND_GAPS 75).
// The head is the node's GET /spots/:id (name, how many are in, the end), the pinned card its pinned text split by line (SpotPinLine
// per line after the first), the tiles its GET /spots/:id/messages drawn as the feed's tiles with «here» for the distance.
// The archive draws no screen for writing into a spot, so «write» stays hidden until one is given (onWrite unset).
// Any 404 means the spot ended, closed, or the person is no member (relay/node/src/routes/spots.ts): the app shows spot-gone.
import { useEffect, useRef, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { SpotFeedScreen } from "../nd4/screens/spot-feed.gen";
import { RailTablet } from "../shell/TabBar";
import { FeedOffline } from "../nd4/screens/feed-states.gen";
import { SpotPinLine } from "../nd4/screens/spot-pin-line.gen";
import { FEED_TILE_FS, FeedTile } from "../nd4/screens/feed-tile.gen";
import { useColumns } from "./feed-card";
import { textSize } from "./feed-logic";

type Item = { id: string; text: string; created_at: number; mine: boolean };
const clock = (at: number): string => new Date(at * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function spotMeta(s: SpotView): string {
  return [s.inside !== undefined ? say("app.spot_feed.inside", { n: s.inside }) : "", s.closed === true ? say("app.spot_feed.closed") : "", say("app.spot_scan.open_till", { time: clock(s.ends_at) })]
    .filter(Boolean).join(" · ");
}

export function SpotFeed({ client, id, onBack, onGone, onLeft, onWrite, onManage }: { client: Client; id: string; onBack: () => void; onGone: () => void; onLeft: () => void; onWrite?: () => void; onManage?: () => void }) {
  const [spot, setSpot] = useState<SpotView | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const columns = useColumns(listRef);
  useEffect(() => {
    let live = true;
    Promise.all([client.spot(id), client.spotMessages(id)]).then(([s, m]) => {
      if (!live) return;
      if (s.status === 404 || m.status === 404) return onGone();
      if (s.status !== 200 || m.status !== 200) return setFailed(true);
      setSpot(s.body);
      setItems(m.body.items);
    }, (e) => { if (live) setFailed(true); console.error(e); });
    return () => { live = false; };
  }, [client, id, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  const retry = () => { setFailed(false); setTries((n) => n + 1); };
  // the organiser has no way out but closing (spots.ts leave: 409): for them the place of «Leave» opens their spot's page (77)
  const leave = () => spot?.mine ? (onManage ?? onBack)() : client.leaveSpot(id).then((r) => { if (r.status < 300 || r.status === 404) onLeft(); }, (e) => console.error(e));
  const [head, ...rest] = (spot?.pinned ?? "").split("\n").filter((l) => l.trim());
  const wide = useDrawing();
  return (
    <main className="k-screen nd-screen" data-screen="spot-feed" data-width={wide === "tablet" ? "tablet" : undefined} data-state={spot ? "ready" : failed ? "failed" : "loading"}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <SpotFeedScreen backLabel={say("common.back")} onBack={onBack} title={say("app.spot_feed.title")} name={spot?.name ?? ""} meta={spot ? spotMeta(spot) : ""}
        leaveText={say(spot?.mine ? "app.spot_feed.manage" : "app.spot_feed.leave")} onLeave={leave} pinHead={say("app.spot_feed.pin_head")} pinned={head}
        lines={rest.map((l, i) => <SpotPinLine key={i} text={l} />)} writeLabel={say("app.spot_feed.write")} onWrite={onWrite}
        feed={<>
        {/* T-082 F29: a failed load says so and asks again; a load under way shows it is one (they looked the same, empty) */}
        {!spot && failed && <FeedOffline title={say("app.feed.err_title")} body={say("app.feed.err_body")} note="" retryLabel={say("app.feed.retry")} onRetry={retry} />}
        {!spot && !failed && (
          <div className="k-stack" role="status" data-testid="spot-feed-loading">
            <p className="k-sub">{say("app.spot_feed.loading")}</p>
            {[0, 1, 2].map((i) => <div key={i} className="k-tk-row k-ghost" aria-hidden="true" />)}
          </div>
        )}
        <div className="k-grid2" ref={listRef} data-testid="spot-feed-list">
          {Array.from({ length: columns }, (_, col) => (
            <ul key={col}>
              {items.map((it, i) => i % columns === col && (
                <li key={it.id}><FeedTile id={it.id} testid="spot-tile" d={Math.min(i, 3)} dist={say("app.spot_feed.here")} text={it.text} fs={FEED_TILE_FS[textSize(it.text)]}
                  likes={0} likesLabel="" counted={false} mine={it.mine} mineLabel={say("app.spot_feed.mine")} onOpen={() => {}} /></li>
              ))}
            </ul>
          ))}
        </div>
        </>} />
    </main>
  );
}
