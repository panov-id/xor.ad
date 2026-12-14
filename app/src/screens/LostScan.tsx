// newdesign4 69 `lost-scan`: a lost notice's page at /l/<id>, the flyer's QR (screen 68). It opens with no seat and no PIN, as an
// offer's /o/<code> does (shell/App.tsx): the node's page answer (lost-logic lostPageOf) and an anonymous mark (screen 67's form,
// sent by markAnonymously). Found and gone are said in the head's place. «Open sosed» is the app's start.
import { useEffect, useState } from "react";
import { NODE_BASE } from "../config";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { RailTablet } from "../shell/TabBar";
import { LostScanScreen } from "../nd4/screens/lost-scan.gen";
import { LostScanScreenLaptop } from "../nd4/screens/lost-scan-laptop.gen";
import { LostScanScreenTablet } from "../nd4/screens/lost-scan-tablet.gen";
import { flyerWords } from "./flyer-logic";
import { type LostPage, lostPageOf, markAnonymously, readLostPage } from "./lost-logic";
import { LinkGone } from "./LinkGone";
import { LostSeen } from "./LostSeen";

export function LostScan({ id, onOpen, fetcher = fetch }: { id: string; onOpen: () => void; fetcher?: typeof fetch }) {
  const wide = useDrawing();
  const [page, setPage] = useState<LostPage | null>(null);
  const [seeing, setSeeing] = useState(false);
  const [round, setRound] = useState(0);
  const [thanked, setThanked] = useState(false);
  useEffect(() => {
    let live = true;
    readLostPage(NODE_BASE, id, fetcher).then((a) => { if (live) setPage(lostPageOf(a.status, a.body)); }, () => { if (live) setPage({ state: "failed" }); });
    return () => { live = false; };
  }, [id, round, fetcher]);
  if (seeing) return <LostSeen submit={(m) => markAnonymously(NODE_BASE, id, m, fetcher)} onBack={() => setSeeing(false)} onDone={() => { setSeeing(false); setThanked(true); setRound((r) => r + 1); }} />;
  // newdesign4 45: a notice the node says is gone (or never knew) is the «link gone» screen, not the flyer's page
  if (page?.state === "gone") return <LinkGone onOpen={onOpen} />;
  const Gen = wide === "laptop" ? LostScanScreenLaptop : wide === "tablet" ? LostScanScreenTablet : LostScanScreen;
  const live = page?.state === "live" ? page : null;
  const words = live ? flyerWords(live.text) : { head: say(page === null ? "app.scan.loading" : `app.scan.${page.state}`), rest: "" };
  return (
    <main className="k-screen nd-screen" data-screen="lost-scan" data-state={page?.state ?? "loading"} data-width={wide}>
      {wide === "tablet" && <RailTablet active="feed" />}
      <Gen backLabel={say("app.scan.open")} onBack={onOpen} kindText={say("app.lost.kind_lost")} head={words.head} rest={words.rest}
        seenText={live ? say("app.lost.seen_n", { n: live.marks }) : ""}
        map={thanked ? <p data-testid="scan-thanks" style={{ margin: 0, padding: "var(--lost-mark-pad)", fontSize: "var(--lost-mark-fs)" }}>{say("app.scan.thanks")}</p> : null}
        zoomIn={say("app.lost.zoom_in")} zoomOut={say("app.lost.zoom_out")} onZoomIn={() => {}} onZoomOut={() => {}}
        note={say("app.scan.note")} openText={say("app.scan.open")} onOpen={onOpen}
        seenHere={say("app.scan.seen_here")} onSeen={() => { if (live) setSeeing(true); }} />
    </main>
  );
}
