// newdesign4 76: a spot's link `/s/<code>` opened with no seat and no PIN (shell/App.tsx), as a lost flyer's /l/<id> is. The node
// says live or gone (spot-logic readSpotLink); gone and a failed read show screen 76. A live code shows screen 74 (spot-scan);
// «Check in» hands the code to the app (onCheckIn), which joins once a seat is open.
import { useEffect, useState } from "react";
import { NODE_BASE } from "../config";
import { say } from "../i18n";
import { type SpotLink, readSpotLink } from "./spot-logic";
import { SpotGone } from "./SpotGone";
import { SpotScan } from "./SpotScan";

export function SpotLinkPage({ code, onStreet, onCheckIn, fetcher = fetch }: { code: string; onStreet: () => void; onCheckIn: (code: string) => void; fetcher?: typeof fetch }) {
  const [link, setLink] = useState<SpotLink | null>(null);
  useEffect(() => {
    let live = true;
    readSpotLink(NODE_BASE, code, fetcher).then((l) => { if (live) setLink(l); }, () => { if (live) setLink({ state: "failed" }); });
    return () => { live = false; };
  }, [code, fetcher]);
  if (link && link.state !== "live") return <SpotGone onBack={onStreet} onStreet={onStreet} />;
  if (link) return <SpotScan name={link.name} endsAt={link.endsAt} onClose={onStreet} onCheckIn={() => onCheckIn(code)} />;
  return <main className="k-screen nd-screen" data-screen="spot-link" data-state="loading"><p>{say("app.scan.loading")}</p></main>;
}
