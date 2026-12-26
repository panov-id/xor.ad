// newdesign4 74 `spot-scan`: a live spot's code, scanned, in the redesign (T-090.9, sheets spot-link, spot-link-loading, spot-link-failed): a page
// with no menu, for it opens with no seat. It shows the spot's name and when it ends. The node tells a stranger only those two (GET /s/:code);
// the pinned card and the count are for members, so they are not drawn here. «Check in» hands the code to the app, which joins after the
// unlock (POST /spots/join).
import type { ReactNode } from "react";
import { brand } from "@brand";
import { say } from "../i18n";
import { Button, Card, Fill, Foot, List, Mark, Orb, Row, RwScreen, Top } from "../rw";
import { clock } from "./spot-parts";

/** A page behind a spot's link: the sign, the words, what one should know, two answers. */
export function SpotDoor({ screen, state, title, onClose, help, role, testid, orb, head, under, rows, foot }: {
  screen: string; state?: string; title: string; onClose: () => void; help?: ReactNode; role?: "status" | "alert"; testid?: string;
  orb: ReactNode; head: ReactNode; under: ReactNode; rows: ReactNode; foot: ReactNode;
}) {
  return (
    <RwScreen name={screen} title={title} data-state={state} aside={null}>
      <Top note={<span className="rw-spots-brand"><Mark size={40} />{brand.name}</span>} onBack={onClose} backIcon="close" backLabel={say("common.back")} backTestid="spot-scan-close">{help}</Top>
      <Fill mid col className="rw-spots-wide">
        <Card className="rw-spots-door rw-rise" role={role} data-testid={testid}>
          <div className="rw-spots-who">{orb}<div className="rw-stack" data-gap="8">{head}{under}</div></div>
          <List className="rw-spots-in">{rows}</List>
        </Card>
      </Fill>
      {foot}
    </RwScreen>
  );
}

export function SpotScan({ name, endsAt, onClose, onCheckIn, busy = false }: { name: string; endsAt: number; onClose: () => void; onCheckIn: () => void; busy?: boolean }) {
  return (
    <SpotDoor screen="spot-scan" title={name} onClose={onClose} testid="spot-scan" orb={<Orb icon="lock" hero />}
      head={<h1 className="rw-h1" data-testid="spot-scan-name">{name}</h1>} under={<p className="rw-sub" data-testid="spot-scan-meta">{say("app.spot_scan.open_till", { time: clock(endsAt) })}</p>}
      rows={<><Row icon="phrase" title={say("rw.spots.closed_only")} data-testid="spot-scan-note" /><Row icon="place" title={say("rw.spots.street_stays")} /></>}
      foot={<Foot col>
        <Button kind="soft" onClick={onClose} data-testid="spot-scan-not-now">{say("app.spot_scan.not_now")}</Button>
        <Button icon="door" wait={busy} onClick={onCheckIn} data-testid="spot-check-in">{say("app.spot_scan.check_in")}</Button>
      </Foot>} />
  );
}
