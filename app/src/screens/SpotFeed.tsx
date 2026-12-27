// newdesign4 75 `spot-feed`: a spot from inside, in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html spot, spot-owner).
// The head is the node's GET /spots/:id (name, how many are in, the end), the pinned card its pinned text split by line (the first line, then
// the useful ones; at 1440 it stands in the side panel), the tiles its GET /spots/:id/messages with «here» for the distance.
// «Write» under a loaded spot opens the sheet of SpotWrite.tsx (owner 27.12.2026: the button is needed); the sent phrase goes first, as the node orders them.
// Any 404 means the spot ended, closed, or the person is no member (relay/node/src/routes/spots.ts): the app shows spot-gone.
import { useEffect, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { say } from "../i18n";
import { Badge, Button, Chip, Empty, Failed, Fill, Foot, Ico, List, nth, Round, Row, RwScreen, Say, saySize, Sheet, Tile, TileFoot, Tiles, Top } from "../rw";
import { Bar, clock, Facts, goSpot, pinnedLines, SpotBones, SpotHelp, type SpotLine, SpotOwn, SpotPinned } from "./spot-parts";
import type { SpotDrafts } from "./spot-logic";
import { SpotWrite } from "./SpotWrite";

export function spotMeta(s: SpotView): string {
  return [s.inside !== undefined ? say("app.spot_feed.inside", { n: s.inside }) : "", s.closed === true ? say("app.spot_feed.closed") : "", say("app.spot_scan.open_till", { time: clock(s.ends_at) })]
    .filter(Boolean).join(" · ");
}

export function SpotFeed({ client, id, drafts, onBack, onGone, onLeft, onManage }: { client: Client; id: string; drafts: SpotDrafts; onBack: () => void; onGone: () => void; onLeft: () => void; onManage?: () => void }) {
  const [spot, setSpot] = useState<SpotView | null>(null);
  const [items, setItems] = useState<SpotLine[]>([]);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [menu, setMenu] = useState(false);
  const [writing, setWriting] = useState(false);
  const over = () => { drafts.drop(id); onGone(); };
  useEffect(() => {
    let live = true;
    Promise.all([client.spot(id), client.spotMessages(id)]).then(([s, m]) => {
      if (!live) return;
      if (s.status === 404 || m.status === 404) return over();
      if (s.status !== 200 || m.status !== 200) return setFailed(true);
      setSpot(s.body);
      setItems(m.body.items);
    }, (e) => { if (live) setFailed(true); console.error(e); });
    return () => { live = false; };
  }, [client, id, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  const retry = () => { setFailed(false); setTries((n) => n + 1); };
  // the organiser has no way out but closing (spots.ts leave: 409): for them the place of «Leave» opens their spot's page (77)
  const leave = () => spot?.mine ? (onManage ?? onBack)() : client.leaveSpot(id).then((r) => { if (r.status < 300 || r.status === 404) onLeft(); }, (e) => console.error(e));
  const leaveText = say(spot?.mine ? "app.spot_feed.manage" : "app.spot_feed.leave");
  const [head, ...rest] = pinnedLines(spot?.pinned);
  const state = spot ? "ready" : failed ? "failed" : "loading";
  const title = say("app.spot_feed.title");
  const from = (act: () => void) => () => { setMenu(false); act(); };
  return (
    <RwScreen name="spot-feed" title={title} data-state={state} tab="feed" sub
      aside={spot?.mine ? <SpotOwn client={client} id={id} spot={spot} at="spot" /> : <SpotPinned state={state} head={head} lines={rest} />} asideLabel={say(spot?.mine ? "app.spot_mine.title" : "app.spot_feed.pin_head")}>
      <Top title={title} onBack={onBack} backTestid="spot-feed-back">
        <SpotHelp />
        <Round icon="more" label={say("app.chat.more")} onClick={() => setMenu(true)} data-testid="spot-more" />
      </Top>
        <div className="rw-card rw-spots-meta">
        {/* the keys: one element that only changed its class kept the turn of the spinner, and the lock stood askew */}
        {state === "loading" ? <span key="wait" className="rw-spin rw-ink"><Ico name="refresh" size={24} /></span> : <span key="lock" className="rw-ink"><Ico name="lock" size={24} /></span>}
        <div className="rw-grow">
          {spot ? <><p className="rw-h3" data-testid="spot-feed-name">{spot.name}</p><p className="rw-sub" data-testid="spot-feed-meta">{spotMeta(spot)}</p></>
            : failed ? <div className="rw-spots-bones rw-stack" data-gap="8" data-still=""><Bar w={60} /><Bar w={84} /></div>
            : <div className="rw-stack" data-gap="8"><p className="rw-h3" role="status" data-testid="spot-feed-loading">{say("app.spot_feed.loading")}</p><Bar w={80} /></div>}
        </div>
        <Chip className="rw-spots-act" onClick={leave} data-testid="spot-leave">{leaveText}</Chip>
      </div>
      {/* T-082 F29: a failed load says so and asks again; a load under way shows it is one (they looked the same, empty) */}
      {!spot && failed && (
        <div className="rw-spots-over">
          <SpotBones still />
          <Failed title={say("app.feed.err_title")} text={say("app.feed.err_body")} onAgain={retry} again={say("app.feed.retry")} testid="error" />
        </div>
      )}
      {!spot && !failed && <div className="rw-spots-over"><SpotBones /></div>}
      {spot && (
        <Fill className="rw-spots-soft" mid={items.length === 0} data-testid="spot-feed-list">
          {head && (
            <div className="rw-card rw-spots-pinned rw-no-laptop rw-rise">
              <p className="rw-lbl rw-line" data-gap="8"><Ico name="pin" size={18} />{say("app.spot_feed.pin_head")}</p>
              <Say size="m" data-testid="spot-feed-pinned">{head}</Say>
              {rest.length > 0 && <Facts lines={rest} />}
            </div>
          )}
          {items.length === 0 ? <Empty icon="phrase" title={say("rw.spots.quiet")} text={say("rw.spots.quiet_text")} testid="spot-feed-quiet" /> : (
            <Tiles>
              {items.map((it, i) => (
                <Tile key={it.id} className="rw-rise" style={nth(Math.min(i, 7))} data-testid="spot-tile">
                  <Say size={saySize(it.text)}>{it.text}</Say>
                  <TileFoot>{it.mine ? <Badge>{say("app.spot_feed.mine")}</Badge> : <span data-testid="dist">{say("app.spot_feed.here")}</span>}</TileFoot>
                </Tile>
              ))}
            </Tiles>
          )}
        </Fill>
      )}
      <SpotWrite client={client} id={id} drafts={drafts} open={writing} onClose={() => setWriting(false)} onGone={over}
        onSent={(line) => {
          if (!spot) return setTries((n) => n + 1);   // sent before this screen had its feed: the load under way may be without it
          setItems((was) => [line, ...was.filter((x) => x.id !== line.id)]);
          // the organiser's side panel counts the phrases (spot-parts.tsx SpotOwn); a view with no count keeps none
          setSpot((was) => was?.phrases === undefined ? was : { ...was, phrases: was.phrases + 1 });
        }} />
      {state === "ready" && <Foot col><Button icon="write" onClick={() => setWriting(true)} data-testid="spot-write">{say("rw.spots.write")}</Button></Foot>}
      {menu && (
        <Sheet title={spot?.name ?? title} onClose={() => setMenu(false)} testid="spot-menu">
          <List>
            <Row icon="refresh" title={say("rw.spots.refresh")} onClick={from(retry)} data-testid="spot-refresh" />
            {spot?.mine && <Row icon="pin" title={say("app.spot_mine.pin")} go onClick={from(() => goSpot({ at: "spot-pin", id }))} />}
            {spot?.mine && <Row icon="qr" title={say("app.spot_mine.door")} go onClick={from(() => goSpot({ at: "spot-live", id }))} />}
            <Row icon={spot?.mine ? "keys" : "door"} title={leaveText} go={spot?.mine} onClick={from(leave)} />
          </List>
        </Sheet>
      )}
    </RwScreen>
  );
}
