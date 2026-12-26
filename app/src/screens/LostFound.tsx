// newdesign4 70 `lost-found`: the author's own notice, just marked found (POST /feed/:id/found, client.found), in the redesign (T-090.8,
// docs/design/canvas/redesign/src/lost.html lost-found). The line under it counts the marks neighbours left (66's list); the node counts no flyer
// scans, so none are said. «Say thanks» is a new phrase.
import { say } from "../i18n";
import { Badge, Button, Card, Fill, Foot, Ico, List, nth, Orb, Row, RwScreen, Say, Top } from "../rw";
import { LostHelp } from "./LostSeen";

export function LostFound({ marks, text, onBack, onThanks }: { marks: number; text: string; onBack: () => void; onThanks?: () => void }) {
  const line = `${say("app.found.line_a")} ${say("app.found.line_b")}`;
  return (
    <RwScreen name="lost-found" title={say("app.found.title")} tab="feed" sub>
      <Top onBack={onBack} backIcon="close" backLabel={say("common.back")} backTestid="composer-back" col><LostHelp lines={[line, say("app.found.note")]} /></Top>
      <Fill mid col className="rw-lost-joy">
        <Orb icon="check" hero big />
        <div className="rw-stack rw-center">
          <h1 className="rw-lost-head" data-testid="found-head">{say("app.found.title")}</h1>
          <p className="rw-lead rw-lost-glad">{line}</p>
        </div>
        <Card className="rw-lost-notice rw-rise">
          <Badge icon="check">{say("app.lost.found_mark")}</Badge>
          <Say data-testid="found-text">{text}</Say>
        </Card>
        <List className="rw-rise" style={nth(1)}>
          <Row icon={<Ico name="eye" size={28} />} title={<span data-testid="found-helped">{marks > 0 ? say("app.found.helped", { n: marks }) : say("app.found.helped_none")}</span>} note={<span data-testid="found-note">{say("app.found.note")}</span>} />
        </List>
      </Fill>
      <Foot col><Button icon="hand" onClick={onThanks ?? onBack} data-testid="found-thanks">{say("app.found.thanks")}</Button></Foot>
    </RwScreen>
  );
}
