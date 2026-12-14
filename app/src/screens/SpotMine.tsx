// newdesign4 77 `spot-mine`: the organiser's own spot (spot-mine*.gen.tsx at 390/820/1440). The node's organiser view (GET /spots/:id,
// relay/node/src/routes/spots.ts organiserView) gives the name, closed, the end, the cap and the three counts — never a who.
// «Change paper code» rotates (POST /spots/:id/rotate) and shows the new poster (72); «Open till» extends by up to 24 hours, the node
// capping the end at now + 24 h (owner 09.11); «Close the spot now» asks a second tap, since a closed spot cannot be opened again.
// The pinned message (78) and the live door code (73) have no screen yet: their rows stay inert until those screens are built.
import { useEffect, useRef, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { RailTablet } from "../shell/TabBar";
import { SpotMineScreen } from "../nd4/screens/spot-mine.gen";
import { SpotMineScreenTablet as SpotMineTablet } from "../nd4/screens/spot-mine-tablet.gen";
import { SpotMineScreenLaptop as SpotMineLaptop } from "../nd4/screens/spot-mine-laptop.gen";

const clock = (at: number): string => new Date(at * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export const EXTEND_HOURS = 24;

export function SpotMine({ client, id, onBack, onGone, onPoster, onClosed, onPin, onDoor }:
  { client: Client; id: string; onBack: () => void; onGone: () => void; onPin: () => void; onDoor: () => void; onPoster: (code: string, name: string, closed: boolean) => void; onClosed: () => void }) {
  const [spot, setSpot] = useState<SpotView | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  // what the last action came back with, said in the note's place: refused, too often (with the wait), or nothing to extend
  const [said, setSaid] = useState<string | null>(null);
  // a ref, not state: two taps in one tick both see busy=false before React draws again
  const going = useRef(false);
  // «Close» armed by a first tap disarms itself, so a stray tap minutes later cannot close the spot for good
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 4000); return () => clearTimeout(t); }, [sure]);
  const wide = useDrawing();
  useEffect(() => {
    let live = true;
    client.spot(id).then((r) => {
      if (!live) return;
      if (r.status === 404) return onGone();
      if (r.status !== 200 || !r.body.mine) return setFailed(true);
      setSpot(r.body);
    }, (e) => { if (live) setFailed(true); console.error(e); });
    return () => { live = false; };
  }, [client, id]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const Gen = wide === "laptop" ? SpotMineLaptop : wide === "tablet" ? SpotMineTablet : SpotMineScreen;
  const s = spot;
  return (
    <main className="k-screen nd-screen" data-screen="spot-mine" data-width={wide} data-state={s ? "ready" : failed ? "failed" : "loading"}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.spot_mine.title")} name={s?.name ?? ""}
        kind={say(s?.closed ? "app.spot_mine.closed" : "app.spot_mine.open")}
        scans={String(s?.scans ?? 0)} scansText={say("app.spot_mine.scans")}
        inside={s ? (s.cap ? `${s.inside ?? 0}/${s.cap}` : String(s.inside ?? 0)) : ""} insideText={say("app.spot_mine.inside")}
        phrases={String(s?.phrases ?? 0)} phrasesText={say("app.spot_mine.phrases")}
        pinHead={say("app.spot_mine.pin")} pinned={s?.pinned ?? say("app.spot_mine.no_pin")} onPin={onPin}
        doorText={say("app.spot_mine.door")} doorMark={say("app.spot_mine.live")} onDoor={onDoor}
        rotateText={say("app.spot_mine.rotate")} rotateNote={say("app.spot_mine.rotate_note")}
        onRotate={() => s && act(() => client.rotateSpot(id), (b) => onPoster(b.paper_code, s.name, s.closed === true))}
        tillText={say("app.spot_mine.till")} till={s ? clock(s.ends_at) : ""}
        onTill={() => act(() => client.extendSpot(id, EXTEND_HOURS), (b) => { if (s && b.ends_at <= s.ends_at) setSaid(say("app.spot_mine.at_most")); setSpot((was) => was && { ...was, ends_at: b.ends_at }); })}
        closedText={say("app.spot_mine.closed")} closedMark={say(s?.closed ? "app.spot_mine.on" : "app.spot_mine.off")}
        note={said ?? say("app.spot_mine.note")} closeText={say(sure ? "app.spot_mine.close_sure" : "app.spot_mine.close")}
        onClose={() => sure ? act(() => client.closeSpot(id), () => onClosed()) : setSure(true)} busy={busy} />
    </main>
  );
}
