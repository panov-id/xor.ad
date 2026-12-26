// newdesign4 76: a spot's link `/s/<code>` opened with no seat and no PIN (shell/App.tsx), as a lost flyer's /l/<id> is. The node
// says live or gone (spot-logic readSpotLink); gone shows screen 76, a failed read says so and asks again (T-090.9, sheet spot-link-failed).
// A live code shows screen 74 (spot-scan); «Check in» hands the code to the app (onCheckIn), which joins once a seat is open.
import { useEffect, useState } from "react";
import { NODE_BASE } from "../config";
import { say } from "../i18n";
import { ROUTES } from "../router";
import { Button, Foot, Ico, Orb, Row } from "../rw";
import type { Tab } from "../shell/TabBar";
import { type SpotLink, readSpotLink } from "./spot-logic";
import { Bar, SpotHelp } from "./spot-parts";
import { SpotGone } from "./SpotGone";
import { SpotDoor, SpotScan } from "./SpotScan";

// no seat here: a section of the menu is its address, the gate (the PIN, the start) comes first
const toTab = (tab: Tab) => { location.assign(tab === "say" ? ROUTES.composer : tab === "chats" ? ROUTES.inbox : tab === "tables" ? ROUTES.tables : tab === "me" ? ROUTES.me : ROUTES.feed); };

export function SpotLinkPage({ code, onStreet, onCheckIn, fetcher = fetch }: { code: string; onStreet: () => void; onCheckIn: (code: string) => void; fetcher?: typeof fetch }) {
  const [link, setLink] = useState<SpotLink | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    readSpotLink(NODE_BASE, code, fetcher).then((l) => { if (live) setLink(l); }, () => { if (live) setLink({ state: "failed" }); });
    return () => { live = false; };
  }, [code, fetcher, tries]);
  const again = () => { setLink(null); setTries((n) => n + 1); };
  if (link?.state === "failed") return (
    <SpotDoor screen="spot-gone" state="failed" title={say("rw.spots.link_failed")} onClose={onStreet} help={<SpotHelp />} role="alert"
      orb={<Orb icon="wifi-off" big />} head={<h1 className="rw-h1" data-testid="spot-link-failed">{say("rw.spots.link_failed")}</h1>} under={<p className="rw-lead">{say("rw.spots.link_failed_text")}</p>}
      rows={<Row icon="qr" title={say("app.spot_gone.hint")} />}
      foot={<Foot col className="rw-spots-foot-v">
        <Button kind="soft" onClick={onStreet} data-testid="spot-gone-street">{say("app.spot_gone.street")}</Button>
        <Button icon="refresh" onClick={again} data-testid="retry">{say("rw.common.again")}</Button>
      </Foot>} />
  );
  if (link && link.state !== "live") return <SpotGone onBack={onStreet} onStreet={onStreet} onTab={toTab} />;
  if (link) return <SpotScan name={link.name} endsAt={link.endsAt} onClose={onStreet} onCheckIn={() => onCheckIn(code)} />;
  return (
    <SpotDoor screen="spot-link" state="loading" title={say("app.spot_feed.loading")} onClose={onStreet} role="status"
      orb={<span className="rw-orb" data-size="l" aria-hidden="true"><span className="rw-spin"><Ico name="refresh" size={40} /></span></span>}
      head={<h1 className="rw-h1">{say("app.spot_feed.loading")}</h1>} under={<Bar w={44} />}
      rows={<><Row icon="phrase" title={<span className="rw-stack" data-gap="8"><Bar w={100} /><Bar w={72} /></span>} /><Row icon="place" title={<Bar w={86} />} /></>}
      foot={<Foot col>
        <Button kind="soft" onClick={onStreet} data-testid="spot-scan-not-now">{say("app.spot_scan.not_now")}</Button>
        <Button icon="door" off>{say("app.spot_scan.check_in")}</Button>
      </Foot>} />
  );
}
