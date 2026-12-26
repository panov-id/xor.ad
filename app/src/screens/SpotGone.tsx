// newdesign4 76 `spot-gone`: a scanned spot code that opens nothing — rotated, past its window, the spot full or closed. One state for
// all of them (the node answers them alike, so a probe learns nothing); «Open my street» leaves for the feed. In the redesign (T-090.9).
// The sheet lists the street's phrases beside it at 1440; the code is opened with no seat, and the node reads the feed to a seat alone
// (depth/core/client.ts feed is signed), so the way to the street and what the codes are stand there instead.
import { say } from "../i18n";
import { storedPlace } from "../place";
import { Button, Card, Fill, Foot, Ico, List, nth, Orb, Row, RwScreen, Top } from "../rw";
import type { Tab } from "../shell/TabBar";
import { HowSpots, SpotHelp } from "./spot-parts";

/** `onTab`: the menu's ways when there is no seat (SpotLinkPage.tsx); left out, the shell's own. */
export function SpotGone({ onBack, onStreet, onTab }: { onBack: () => void; onStreet: () => void; onTab?: (tab: Tab) => void }) {
  const place = storedPlace();
  return (
    <RwScreen name="spot-gone" title={say("app.spot_gone.title")} data-state="gone" tab="feed" sub onTab={onTab} asideLabel={say("rw.spots.street")} aside={<>
      <button type="button" className="rw-spots-to" onClick={onStreet} data-testid="spot-gone-aside">
        <span className="rw-grow"><b className="rw-h2">{say("rw.spots.street")}</b>{place.chosen && place.name && <span className="rw-sub">{place.name}</span>}</span><Ico name="chev" size={18} />
      </button>
      <HowSpots />
      <p className="rw-sub rw-spots-foot-note">{say("rw.spots.street_stays")}</p>
    </>}>
      <Top note={<span className="rw-spots-brand">{say("app.spot_feed.title")}</span>} onBack={onBack} backIcon="close" backLabel={say("common.back")} backTestid="composer-back" col><SpotHelp /></Top>
      <Fill mid col>
        <Card className="rw-spots-door rw-rise" data-lone="">
          <div className="rw-spots-who">
            <Orb icon="lock" big />
            <div className="rw-stack" data-gap="8">
              <h1 className="rw-h1" data-testid="spot-gone-head">{say("app.spot_gone.title")}</h1>
              <p className="rw-lead">{say("app.spot_gone.line_a")} {say("app.spot_gone.line_b")}</p>
            </div>
          </div>
        </Card>
        <List className="rw-rise" style={nth(1)}><Row icon="qr" title={say("app.spot_gone.hint")} data-testid="spot-gone-hint" /></List>
      </Fill>
      <Foot col className="rw-spots-one"><Button icon="feed" onClick={onStreet} data-testid="spot-gone-street">{say("app.spot_gone.street")}</Button></Foot>
    </RwScreen>
  );
}
