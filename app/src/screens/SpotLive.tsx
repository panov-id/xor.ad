// newdesign4 73 `spot-live`: the organiser shows the door code at the entrance (spot-live*.gen.tsx at 390/820/1440). The node gives a
// live code for its time window (GET /spots/:id/live, relay/node/src/lib/spot_code.ts liveCode: { code, expires_at }); the QR leads to
// <origin>/s/<code> like the poster's, and a new code is fetched when the old one ends. «Pause» hides the code and stops fetching;
// «Full screen» asks the browser for it. The counts come from the organiser's view (GET /spots/:id).
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { SpotLiveScreen } from "../nd4/screens/spot-live.gen";
import { SpotLiveScreenTablet } from "../nd4/screens/spot-live-tablet.gen";
import { SpotLiveScreenLaptop } from "../nd4/screens/spot-live-laptop.gen";
import { RailTablet } from "../shell/TabBar";
import { qrModules } from "./flyer-logic";
import { posterLink, liveCodeOk } from "./spot-logic";

export const RING = 75.4; // the archive's ring: 2π·12
const clock = (at: number): string => new Date(at * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** «m:ss» till the code ends, and the ring's offset: full when a code is new, empty when it ends. */
export function countdown(expiresAt: number, window: number, now: number): { left: string; ring: number } {
  const s = Math.max(0, Math.ceil(expiresAt - now));
  return { left: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, ring: RING * (1 - Math.min(1, s / window)) };
}

export function SpotLive({ client, id, onBack, onGone }: { client: Client; id: string; onBack: () => void; onGone: () => void }) {
  const [spot, setSpot] = useState<SpotView | null>(null);
  const [code, setCode] = useState<{ code: string; expires_at: number; window: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(() => Date.now() / 1000);
  const [failed, setFailed] = useState(false);
  const page = useRef<HTMLElement>(null);
  const wide = useDrawing();
  useEffect(() => {
    let live = true;
    client.spot(id).then((r) => { if (!live) return; if (r.status === 404) return onGone(); if (r.status === 200 && r.body.mine) setSpot(r.body); }, console.error);
    return () => { live = false; };
  }, [client, id]); // eslint-disable-line react-hooks/exhaustive-deps
  // one fetch per window: when the shown code ends (or on start, or after a pause), ask for the next one
  useEffect(() => {
    if (paused || (code && code.expires_at > now)) return;
    let live = true;
    client.liveSpotCode(id).then((r) => {
      if (!live) return;
      if (r.status === 404) return onGone();
      if (r.status !== 200 || !liveCodeOk(r.body)) return setFailed(true);   // an answer without its code or end would draw NaN:NaN and ask again every second
      const at = Date.now() / 1000;
      setFailed(false);
      setCode({ code: r.body.code, expires_at: r.body.expires_at, window: Math.max(1, r.body.expires_at - at) });
    }, (e) => { if (live) setFailed(true); console.error(e); });
    return () => { live = false; };
  }, [client, id, paused, code === null || code.expires_at <= now]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paused) return; const t = setInterval(() => setNow(Date.now() / 1000), 1000); return () => clearInterval(t); }, [paused]);
  const qr = useMemo(() => {
    if (!code || paused) return { size: 1, d: "" };
    const c = qrcode(0, "M"); c.addData(posterLink(location.origin, code.code)); c.make(); return qrModules(c);
  }, [code, paused]);
  const t = code ? countdown(code.expires_at, code.window, now) : { left: "", ring: RING };
  const counts = spot ? say("app.spot_live.counts", { n: spot.inside ?? 0, cap: spot.cap ?? "∞", till: clock(spot.ends_at) }) : "";
  const Gen = wide === "laptop" ? SpotLiveScreenLaptop : wide === "tablet" ? SpotLiveScreenTablet : SpotLiveScreen;
  return (
    <main ref={page} className="k-screen nd-screen" data-screen="spot-live" data-width={wide} data-state={paused ? "paused" : failed ? "failed" : code ? "ready" : "loading"}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("common.back")} onBack={onBack} title={say("app.spot_live.title")} name={spot?.name ?? ""}
        qrBox={`0 0 ${qr.size} ${qr.size}`} qrPath={qr.d} ring={String(paused ? RING : t.ring)}
        left={paused ? say("app.spot_live.paused") : failed ? say("app.spot_live.failed") : code ? say("app.spot_live.left", { t: t.left }) : ""}
        counts={counts} pauseText={say(paused ? "app.spot_live.resume" : "app.spot_live.pause")} onPause={() => setPaused((p) => !p)}
        fullText={say("app.spot_live.full")} onFull={() => { page.current?.requestFullscreen?.().catch(console.error); }} />
    </main>
  );
}
