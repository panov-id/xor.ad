// newdesign4 77 `spot-mine`: the organiser's own spot, in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html). The node's
// organiser view (GET /spots/:id, relay/node/src/routes/spots.ts organiserView) gives the name, closed, the end, the cap and the three counts — never a who.
// «Change paper code» rotates (POST /spots/:id/rotate) and shows the new poster (72); «Open till» extends by up to 24 hours, the node
// capping the end at now + 24 h (owner 09.11); «Close the spot now» asks a second tap, since a closed spot cannot be opened again.
import { useEffect, useRef, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { say } from "../i18n";
import { Badge, Button, Card, Fill, Foot, Ico, List, nth, Row, RwScreen, Stat, Top } from "../rw";
import { Bar, clock, pinnedLines, SpotHelp, SpotInside } from "./spot-parts";

export const EXTEND_HOURS = 24;

export function SpotMine({ client, id, onBack, onGone, onPoster, onClosed, onPin, onDoor }:
  { client: Client; id: string; onBack: () => void; onGone: () => void; onPin: () => void; onDoor: () => void; onPoster: (code: string, name: string, closed: boolean) => void; onClosed: () => void }) {
  const [spot, setSpot] = useState<SpotView | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  // what the last action came back with, said in the note's place: refused, too often (with the wait), or nothing to extend
  const [said, setSaid] = useState<string | null>(null);
  // a ref, not state: two taps in one tick both see busy=false before React draws again
  const going = useRef(false);
  // «Close» armed by a first tap disarms itself, so a stray tap minutes later cannot close the spot for good
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 4000); return () => clearTimeout(t); }, [sure]);
  useEffect(() => {
    let live = true;
    client.spot(id).then((r) => {
      if (!live) return;
      if (r.status === 404) return onGone();
      if (r.status !== 200 || !r.body.mine) return setFailed(true);
      setSpot(r.body);
    }, (e) => { if (live) setFailed(true); console.error(e); });
    return () => { live = false; };
  }, [client, id, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  const retry = () => { setFailed(false); setTries((n) => n + 1); };
  const act = async <T,>(call: () => Promise<{ status: number; body: T; retryAfter?: number }>, then: (body: T) => void) => {
    if (going.current) return;
    going.current = true; setBusy(true); setSaid(null);
    try {
      const r = await call();
      if (r.status === 404) return onGone();
      if (r.status === 200) then(r.body);
      else if (r.status === 429) setSaid(say("app.spot_mine.too_often", { n: Math.max(1, Math.ceil((r.retryAfter ?? 60) / 60)) }));
      else setSaid(say("app.spot_mine.refused"));
    } catch (e) { setSaid(say("app.spot_mine.refused")); console.error(e); } finally { going.current = false; setBusy(false); }
  };
  const s = spot, state = s ? "ready" : failed ? "failed" : "loading";
  // a value that is not here: a bare line while it is on its way, a dash when it did not come
  const val = (v: string | undefined) => v ?? (failed ? "—" : <span className="rw-spots-val"><Bar w={100} /></span>);
  const num = (v: string | undefined, w: number) => v ?? (failed ? "—" : <Bar w={w} tall />);
  return (
    <RwScreen name="spot-mine" title={say("app.spot_mine.title")} data-state={state} tab="feed" sub
      aside={<SpotInside client={client} id={id} state={state} count={s?.phrases ?? 0} />} asideLabel={say("rw.spots.inside")}>
      <Top title={say("app.spot_mine.title")} note={s ? <span data-testid="spot-mine-name">{s.name}</span> : failed ? undefined : <Bar w={56} />} onBack={onBack} backTestid="spot-mine-back" col><SpotHelp /></Top>
      <Fill mid col className="rw-spots-mine">
        {s && <Badge icon="lock">{say(s.closed ? "app.spot_mine.closed" : "app.spot_mine.open")}</Badge>}
        {state === "loading" && <p className="rw-line rw-h3" data-gap="8" role="status"><span className="rw-spin rw-ink"><Ico name="refresh" /></span>{say("app.spot_feed.loading")}</p>}
        {state === "failed" && (
          <Card on className="rw-spots-alarm rw-rise" role="alert" data-testid="failed">
            <div className="rw-line rw-grow">
              <span className="rw-ink"><Ico name="wifi-off" size={32} /></span>
              <div className="rw-grow"><p className="rw-h2">{say("app.feed.err_title")}</p><p className="rw-sub">{say("rw.spots.numbers_back")}</p></div>
            </div>
            <Button icon="refresh" onClick={retry} data-testid="retry">{say("rw.common.again")}</Button>
          </Card>
        )}
        <div className="rw-spots-stats">
          <Stat value={<span data-testid="spot-mine-scans">{num(s ? String(s.scans ?? 0) : undefined, 60)}</span>}>{say("app.spot_mine.scans")}</Stat>
          <Stat value={<span data-testid="spot-mine-inside">{num(s ? (s.cap ? `${s.inside ?? 0}/${s.cap}` : String(s.inside ?? 0)) : undefined, 88)}</span>}>{say("app.spot_mine.inside")}</Stat>
          <Stat value={<span data-testid="spot-mine-phrases">{num(s ? String(s.phrases ?? 0) : undefined, 52)}</span>}>{say("app.spot_mine.phrases")}</Stat>
        </div>
        <List className="rw-spots-own rw-rise" style={nth(1)}>
          <Row icon="pin" title={say("app.spot_mine.pin")} note={s ? <span data-testid="spot-mine-pinned">{pinnedLines(s.pinned)[0] ?? say("app.spot_mine.no_pin")}</span> : failed ? undefined : <Bar w={78} />}
            value={state === "failed" ? "—" : undefined} go={state !== "loading"} onClick={onPin} data-testid="spot-mine-pin" />
          <Row icon="qr" title={say("app.spot_mine.door")} value={state === "loading" ? val(undefined) : say("app.spot_mine.live")} go={state !== "loading"} onClick={onDoor} data-testid="spot-mine-door" />
          <Row icon="refresh" title={say("app.spot_mine.rotate")} note={say("app.spot_mine.rotate_note")} go={state !== "loading"} aria-disabled={!s || busy || undefined}
            onClick={() => s && act(() => client.rotateSpot(id), (b) => onPoster(b.paper_code, s.name, s.closed === true))} data-testid="spot-mine-rotate" />
          <Row icon="clock" title={say("app.spot_mine.till")} value={<span data-testid="spot-mine-till">{val(s ? clock(s.ends_at) : undefined)}</span>} go={state !== "loading"} aria-disabled={!s || busy || undefined}
            onClick={() => s && act(() => client.extendSpot(id, EXTEND_HOURS), (b) => { if (b.ends_at <= s.ends_at) setSaid(say("app.spot_mine.at_most")); setSpot((was) => was && { ...was, ends_at: b.ends_at }); })} data-testid="spot-mine-extend" />
          <Row icon="lock" title={say("app.spot_mine.closed")} value={val(s ? say(s.closed ? "app.spot_mine.on" : "app.spot_mine.off") : undefined)} />
        </List>
        <p className="rw-sub rw-spots-mid" role="status">{said ?? say("app.spot_mine.note")}</p>
      </Fill>
      <Foot col className="rw-spots-one">
        <Button kind="danger" icon="close" off={state === "loading"} wait={busy} onClick={() => sure ? act(() => client.closeSpot(id), () => onClosed()) : setSure(true)} data-testid="spot-close">{say(sure ? "app.spot_mine.close_sure" : "app.spot_mine.close")}</Button>
      </Foot>
    </RwScreen>
  );
}
