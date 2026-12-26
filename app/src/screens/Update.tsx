// docs/newdesign4 screen 15 `update` in the redesign (T-090): over everything (rw-entry.css .rw-entry-over), × at the top (as «Later»),
// the refresh mark, «A new sosed is ready», the version and «takes a second, nothing is lost», «Later» and «Update».
// A plain <main>, not RwScreen: that one moves the focus and the page's title, and «Later» gives the person back the screen as it was.
// Testids: update, update-close, update-line, update-later, update-go.
import { brand } from "@brand";
import { say } from "../i18n";
import { Button, Card, Fill, Foot, Orb, Top } from "../rw";

export function Update({ version, onLater }: { version: string; onLater: () => void }) {
  return (
    <main className="rw-screen rw-entry-over" data-screen="update" role="dialog" aria-modal="true" aria-labelledby="update-title" data-testid="update">
      <div className="rw-frame">
        <div className="rw-pane">
          <Top col onBack={onLater} backIcon="close" backLabel={say("app.update.later")} backTestid="update-close" />
          <Fill mid col>
            <Card className="rw-center rw-rise">
              <Orb big icon="refresh" />
              <h1 id="update-title" className="rw-h1">{say("app.update.title", { name: brand.name })}</h1>
              <p className="rw-lead rw-entry-lines" data-testid="update-line">{`${say("app.update.version", { v: version })}\n${say("app.update.safe")}`}</p>
            </Card>
          </Fill>
          <Foot col>
            <Button kind="soft" onClick={onLater} data-testid="update-later">{say("app.update.later")}</Button>
            <Button onClick={() => location.reload()} data-testid="update-go">{say("app.update.go")}</Button>
          </Foot>
        </div>
      </div>
    </main>
  );
}
