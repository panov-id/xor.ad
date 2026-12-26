// The exit screen of an offer's link (offers spec §6.2): «You're going to» and the domain of the venue's own site — never the whole
// address — and «Open the site», which is the node's own redirect (`/o/<code>/go`, a 302 the node counts). The web's Offer
// (web/src/screens/Offer.tsx) with the reading from depth/core/offer_exit.ts.
// "Report a wrong link" (POST /o/<code>/report, signed) is offered only to an identity open on the page — the exit
// opens before any unlock, so a link alone has no identity to sign with (owner's decision 28.09, WS3); the node
// answers 202 whether the report counted, so the line only says it was received.
// T-090.11, the sheets offer, offer-disabled, offer-missing, offer-failed: docs/design/canvas/redesign/src/offers.html, rw-offers.css.
import { type CSSProperties, type ReactNode, useContext, useEffect, useState } from "react";
import type { Client } from "@sdk/client.ts";
import { type ExitState, readExit } from "@sdk/offer_exit.ts";
import { label, say } from "../i18n";
import { Bones, Button, Card, Fill, Foot, Ico, List, nth, Orb, Row, RwScreen, Top } from "../rw";
import { MeHelp } from "./me/look";
import { InPane } from "./me/parts";

type Report = "idle" | "sending" | "sent" | "failed";

/** What drifts round «no such link» and «did not open»: the icon, its place in %, its tilt, whether it is on the accent. */
type Drift = [icon: string, x: number, y: number, tilt: number, acc?: boolean];
const MISSING: Drift[] = [["offer", 14, 10, -12, true], ["coffee", 38, 14, 6], ["phrase", 64, 9, 9, true], ["bike", 87, 15, -4], ["cat", 12, 27, -10], ["store", 88, 29, 3, true],
  ["ball", 12, 76, -8], ["hand", 87, 77, 5, true], ["talks", 22, 90, -6], ["g-durak", 50, 88, 4], ["place", 78, 91, 11, true]];
const FAILED: Drift[] = [["sun", 13, 12, 8], ["offer", 37, 9, -6, true], ["g-tavli", 63, 14, 9], ["coffee", 86, 10, -4, true], ["phrase", 12, 29, -10, true], ["g-chess", 88, 27, 3],
  ["store", 13, 75, -8, true], ["cat", 87, 76, 5], ["hand", 23, 91, -6, true], ["bike", 51, 87, 4], ["talks", 79, 90, 11]];
const Drifts = ({ all }: { all: Drift[] }) => (
  <>
    {all.map(([icon, x, y, tilt, acc], d) => (
      <span key={icon} className="rw-float" data-accent={acc ? "" : undefined} aria-hidden="true" style={{ "--x": `${x}%`, "--y": `${y}%`, "--tx": `${x}%`, "--ty": `${y}%`, "--r": `${tilt}deg`, "--d": d } as CSSProperties}><Ico name={icon} size={30} /></span>
    ))}
  </>
);

export function Offer({ code, client, onBack }: { code: string; client?: Client; onBack: () => void }) {
  const [state, setState] = useState<ExitState>({ at: "loading" });
  const [report, setReport] = useState<Report>("idle");
  const pane = useContext(InPane);
  useEffect(() => {
    let live = true;
    void readExit(code).then((s) => { if (live) setState(s); });
    return () => { live = false; };
  }, [code]);

  async function reportLink() {
    if (!client || report === "sending") return;
    setReport("sending");
    try {
      const answer = await client.request("POST", `/o/${encodeURIComponent(code)}/report`);
      setReport(answer.status === 202 ? "sent" : "failed");
    } catch {
      setReport("failed");
    }
  }

  const title = say("app.offer.leaving");
  // in the feed's side panel at 1440 (feed-card.tsx) the exit is the panel's inside: no menu, no panel of its own
  const screen = (children: ReactNode) => pane
    ? <RwScreen name="offer" title={title} className="rw-offers-pane" aside={null}>{children}</RwScreen>
    : <RwScreen name="offer" title={title} tab="feed" sub>{children}</RwScreen>;
  const leave = <Button icon="back" onClick={onBack} data-testid="offer-leave">{label("common.back")}</Button>;

  if (state.at === "loading") {
    return screen(<>
      <Top title={title} onBack={onBack} backTestid="offer-back" />
      <Fill mid col>
        <Card aria-busy="true"><p className="rw-line rw-h3" data-gap="8" role="status" data-testid="loading"><span className="rw-spin rw-ink"><Ico name="refresh" /></span>{say("rw.offers.opening")}</p><Bones kind="lines" /></Card>
      </Fill>
    </>);
  }
  if (state.at !== "ok") {
    const missing = state.at === "missing";
    return screen(<>
      <Top title={title} onBack={onBack} backTestid="offer-back" />
      <Card className="rw-offers-void">
        <Drifts all={missing ? MISSING : FAILED} />
        <Orb icon={missing ? "link" : "wifi-off"} />
        <h2 className="rw-h1">{say(missing ? "web.offer.noSuch" : "web.offer.failed")}</h2>
        <p className="rw-lead" data-testid={state.at}>{say(missing ? "web.offer.checkCode" : "web.offer.later")}</p>
      </Card>
      <Foot col>{leave}</Foot>
    </>);
  }

  const { domain, disabled } = state.exit;
  const reportable = !!client && report !== "sent" && !disabled;
  const help = <MeHelp title={title} lines={[["link", say("app.offer.own_site")], ["flag", say("app.offer.report")]]} />;
  return screen(<>
    <Top onBack={onBack} backIcon="close" backTestid="offer-back">{help}</Top>
    <Fill mid col className="rw-offers-exit" data-testid="exit">
      <Orb icon="link" hero={!disabled} />
      <h1 className="rw-h1">{title}</h1>
      <Card className="rw-center rw-offers-goto rw-rise" data-off={disabled ? "" : undefined}>
        <p className="rw-lbl">{say("app.offer.going_to")}</p>
        <p className="rw-offers-domain" data-testid="domain">{domain}</p>
        {!disabled && <p className="rw-lead">{say("app.offer.own_site")}</p>}
      </Card>
      {disabled && (
        <Card on className="rw-rise" style={nth(1)} data-testid="offer-off">
          <p className="rw-line"><span className="rw-ink"><Ico name="alert" size={28} /></span><b className="rw-h2 rw-grow">{say("rw.offers.off_title")}</b></p>
          <p className="rw-lead">{say("rw.offers.off_text")}</p>
        </Card>
      )}
      {reportable && <List className="rw-rise" style={nth(1)}><Row icon="flag" title={say("app.offer.report")} go onClick={() => void reportLink()} aria-disabled={report === "sending" || undefined} data-testid="report" /></List>}
      {report === "sent" && <p className="rw-sub rw-offers-mid" role="status" data-testid="reported">{label("web.offer.reported")}</p>}
      {report === "failed" && <p className="rw-bad" role="alert" data-testid="report-failed">{say("web.offer.later")}</p>}
    </Fill>
    <Foot col>{disabled ? leave : <a className="rw-btn" href={`/o/${encodeURIComponent(code)}/go`} rel="nofollow noopener noreferrer" data-testid="go">{say("app.offer.open")}<Ico name="chev" size={20} /></a>}</Foot>
  </>);
}
