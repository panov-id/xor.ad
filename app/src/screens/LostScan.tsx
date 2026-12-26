// newdesign4 69 `lost-scan`: a lost notice's page at /l/<id>, the flyer's QR (screen 68), in the redesign (T-090.8,
// docs/design/canvas/redesign/src/lost.html lost-page, -found, -failed, -loading, -gone). It opens with no seat and no PIN, as an offer's /o/<code>
// does (shell/App.tsx), so it has no menu: the node's page answer (lost-logic lostPageOf) and an anonymous mark (screen 67's form, sent by
// markAnonymously). «Once more» reads the page again. «Open sosed» is the app's start.
import { type ReactNode, useEffect, useState } from "react";
import { NODE_BASE } from "../config";
import { say } from "../i18n";
import { Badge, Button, Card, Fill, Ico, Notice, nth, Orb, RwScreen, Top } from "../rw";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { adFor } from "../shell/ads";
import { flyerWords } from "./flyer-logic";
import { type LostPage, lostPageOf, markAnonymously, readLostPage } from "./lost-logic";
import { LostHelp, LostSeen } from "./LostSeen";

/** The page of a link: a leaf with what it says, a card with what one can do; beside each other at 1440. `mid`: a sign and a line, in the middle. */
function Page({ name = "lost-scan", state, title, onOpen, backTestid = "composer-back", help, mid, leaf, children }: {
  name?: string; state: string; title: string; onOpen: () => void; backTestid?: string; help: string[]; mid?: boolean; leaf: ReactNode; children: ReactNode;
}) {
  return (
    <RwScreen name={name} title={title} data-state={state} aside={null}>
      <Top onBack={onOpen} backIcon="close" backLabel={say("app.scan.open")} backTestid={backTestid}><LostHelp lines={help} /></Top>
      <Fill mid className="rw-lost-page">
        <Card key={state} className="rw-lost-leaf rw-rise" data-mid={mid ? "" : undefined}>{leaf}</Card>
        <Card className="rw-lost-help rw-rise" style={nth(1)}>{children}</Card>
      </Fill>
    </RwScreen>
  );
}

/** newdesign4 45 `link-gone`: a notice the node says is gone or has never known; «See phrases nearby» and the × start the app. */
function LinkGone({ onOpen }: { onOpen: () => void }) {
  const title = say("app.link_gone.title"), text = say("rw.lost.gone_text");
  return (
    <Page name="link-gone" state="gone" title={title} onOpen={onOpen} backTestid="link-gone-back" help={[text]} mid leaf={<><Orb icon="fade" big /><h1 className="rw-lost-head">{title}</h1></>}>
      <p className="rw-sub" data-testid="tombstone">{text}</p>
      <Button icon="feed" onClick={onOpen} data-testid="link-gone-go">{say("app.link_gone.go")}</Button>
      <AdBoxScreen ad={adFor("dead-link")} />
    </Page>
  );
}

export function LostScan({ id, onOpen, fetcher = fetch }: { id: string; onOpen: () => void; fetcher?: typeof fetch }) {
  const [page, setPage] = useState<LostPage | null>(null);
  const [seeing, setSeeing] = useState(false);
  const [round, setRound] = useState(0);
  const [thanked, setThanked] = useState(false);
  useEffect(() => {
    let live = true;
    readLostPage(NODE_BASE, id, fetcher).then((a) => { if (live) setPage(lostPageOf(a.status, a.body)); }, () => { if (live) setPage({ state: "failed" }); });
    return () => { live = false; };
  }, [id, round, fetcher]);
  const again = () => { setPage(null); setRound((r) => r + 1); };
  if (seeing) return <LostSeen alone submit={(m) => markAnonymously(NODE_BASE, id, m, fetcher)} onBack={() => setSeeing(false)} onDone={() => { setSeeing(false); setThanked(true); setRound((r) => r + 1); }} />;
  // newdesign4 45: a notice the node says is gone (or never knew) is the «link gone» screen, not the flyer's page
  if (page?.state === "gone") return <LinkGone onOpen={onOpen} />;
  const live = page?.state === "live" ? page : null;
  const words = live ? flyerWords(live.text) : { head: say(page === null ? "app.scan.loading" : `app.scan.${page.state}`), rest: "" };
  const state = page?.state ?? "loading", failed = state === "failed", found = state === "found";
  const kind = <Badge icon="alert">{say("app.lost.kind_lost")}</Badge>;
  return (
    <Page state={state} title={words.head} onOpen={onOpen} help={[say("app.scan.note"), say("app.lost.seen_note")]} mid={failed || found} leaf={live ? (
      <>
        {kind}
        <h1 className="rw-lost-name" data-long={[...words.head].length > 40 ? "" : undefined} data-testid="scan-head">{words.head}</h1>
        <p className="rw-lost-rest" data-testid="scan-rest">{words.rest}</p>
        <div className="rw-line"><span className="rw-ink"><Ico name="eye" size={24} /></span><p className="rw-h3" data-testid="scan-seen-count">{say("app.lost.seen_n", { n: live.marks })}</p></div>
      </>
    ) : page === null ? (
      <>
        {kind}
        <span className="rw-bone rw-lost-bone" aria-hidden="true" /><span className="rw-bone rw-lost-bone" aria-hidden="true" /><span className="rw-bone rw-lost-bone" aria-hidden="true" />
        <div className="rw-line" role="status"><span className="rw-spin rw-ink"><Ico name="refresh" size={24} /></span><p className="rw-h3" data-testid="scan-head">{words.head}</p></div>
      </>
    ) : (
      <>
        <Orb icon={failed ? "wifi-off" : "check"} hero={found} big />
        <div role={failed ? "alert" : undefined}><h1 className="rw-lost-head" data-testid="scan-head">{words.head}</h1></div>
      </>
    )}>
      {thanked && <Notice icon="check" data-testid="scan-thanks">{say("app.scan.thanks")}</Notice>}
      <p className="rw-sub" data-testid="scan-note">{say(failed ? "rw.lost.check" : "app.scan.note")}</p>
      {failed ? <Button icon="refresh" onClick={again} data-testid="retry">{say("rw.common.again")}</Button>
        : <Button icon="eye" off={!live} onClick={() => setSeeing(true)} data-testid="scan-seen-here">{say("app.scan.seen_here")}</Button>}
      <Button kind={found ? "main" : "soft"} onClick={onOpen} data-testid="scan-open">{say("app.scan.open")}<Ico name="chev" size={18} /></Button>
    </Page>
  );
}
