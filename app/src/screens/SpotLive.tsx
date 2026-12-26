// newdesign4 73 `spot-live`: the organiser shows the door code at the entrance, in the redesign (T-090.9, docs/design/canvas/redesign/src/spots.html).
// The node gives a live code for its time window (GET /spots/:id/live, relay/node/src/lib/spot_code.ts liveCode: { code, expires_at }); the QR
// leads to <origin>/s/<code> like the poster's, and a new code is fetched when the old one ends. «Pause» hides the code and stops fetching;
// «Full screen» asks the browser for it. The counts come from the organiser's view (GET /spots/:id).
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useState } from "react";
import type { Client, SpotView } from "@sdk/client.ts";
import { label, say } from "../i18n";
import { Button, Fill, Foot, Ico, Orb, RwScreen, Stat, Top } from "../rw";
import { qrModules } from "./flyer-logic";
import { QrCode } from "./print-parts";
import { liveCodeOk, posterLink } from "./spot-logic";
import { Bar, clock, PauseIco, SpotHelp, SpotOwn } from "./spot-parts";

export const RING = 75.4; // the ring's length: 2π·12
export const RETRY_MS = 10_000;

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
  const [tries, setTries] = useState(0);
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
  }, [client, id, paused, tries, code === null || code.expires_at <= now]); // eslint-disable-line react-hooks/exhaustive-deps
  // the page says «trying again», so it does
  useEffect(() => { if (!failed || paused) return; const t = setInterval(() => setTries((n) => n + 1), RETRY_MS); return () => clearInterval(t); }, [failed, paused]);
  useEffect(() => { if (paused) return; const t = setInterval(() => setNow(Date.now() / 1000), 1000); return () => clearInterval(t); }, [paused]);
  const qr = useMemo(() => {
    if (!code || paused) return { size: 1, d: "" };
    const c = qrcode(0, "M"); c.addData(posterLink(location.origin, code.code)); c.make(); return qrModules(c);
  }, [code, paused]);
  const t = code ? countdown(code.expires_at, code.window, now) : { left: "", ring: RING };
  const state = paused ? "paused" : failed ? "failed" : code ? "ready" : "loading";
  const inside = spot ? (spot.cap ? say("rw.spots.of", { n: spot.inside ?? 0, cap: spot.cap }) : String(spot.inside ?? 0)) : "—";
  const pause = (
    <Button key="pause" kind={paused ? "main" : "soft"} icon={paused ? "eye" : undefined} onClick={() => setPaused((p) => !p)} data-testid="spot-live-pause">
      {!paused && <PauseIco />}{say(paused ? "app.spot_live.resume" : "app.spot_live.pause")}
    </Button>
  );
  const full = <Button key="full" kind={paused ? "soft" : "main"} icon="move" onClick={(e) => { e.currentTarget.closest("main")?.requestFullscreen?.().catch(console.error); }} data-testid="spot-live-full">{say("app.spot_live.full")}</Button>;
  return (
    <RwScreen name="spot-live" title={say("app.spot_live.title")} data-state={state} tab="feed" sub
      aside={<SpotOwn client={client} id={id} spot={spot} at="spot-live" />} asideLabel={say("app.spot_mine.title")}>
      <Top title={say("app.spot_live.title")} onBack={onBack} backTestid="spot-live-back" col><SpotHelp /></Top>
      <Fill mid col className="rw-spots-live">
        <div className="rw-spots-code">
          {state === "ready" ? <QrCode size={qr.size} d={qr.d} testid="spot-live-qr" />
            : state === "loading" ? <div className="rw-spots-finders" data-bone="" aria-hidden="true"><i /><i /><i /></div>
            : <div className="rw-spots-hush"><Orb icon={paused ? "hide" : "wifi-off"} /><p className="rw-h1">{paused ? label("app.spot_live.paused") : say("rw.spots.no_code")}</p></div>}
        </div>
        <h2 className="rw-h1 rw-spots-mid" data-testid="spot-live-name">{spot ? spot.name : <Bar w={60} tall />}</h2>
        <p className="rw-spots-left" role={state === "ready" ? undefined : "status"}>
          {state === "ready" && <svg className="rw-spots-ring" width={32} height={32} viewBox="0 0 32 32" aria-hidden="true"><circle cx={16} cy={16} r={12} /><circle className="rw-spots-ring-left" cx={16} cy={16} r={12} strokeDasharray={RING} strokeDashoffset={t.ring} /></svg>}
          {state === "paused" && <PauseIco />}
          {state === "failed" && <span className="rw-spin rw-ink"><Ico name="refresh" size={24} /></span>}
          {state === "loading" && <span className="rw-typing" aria-hidden="true"><i /><i /><i /></span>}
          <span data-testid="spot-live-left">
            {state === "ready" ? say("app.spot_live.left", { t: t.left }) : state === "paused" ? say("app.spot_live.pause").toLocaleLowerCase() : say(state === "failed" ? "rw.spots.trying" : "rw.spots.getting")}
          </span>
        </p>
        <div className="rw-spots-stats rw-no-laptop" data-two="">
          <Stat value={inside}>{say("app.spot_mine.inside")}</Stat>
          <Stat value={spot ? clock(spot.ends_at) : "—"}>{say("app.spot_mine.till").toLocaleLowerCase()}</Stat>
        </div>
        {spot && <p className="rw-lead rw-spots-mid rw-no-phone rw-no-tablet" data-testid="spot-live-counts">{say("app.spot_live.counts", { n: spot.inside ?? 0, cap: spot.cap ?? "∞", till: clock(spot.ends_at) })}</p>}
      </Fill>
      <Foot col className="rw-spots-pair">{paused ? [full, pause] : [pause, full]}</Foot>
    </RwScreen>
  );
}
