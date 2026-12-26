// On its way (T-090, docs/design/canvas/redesign/src/entry.html loading): the name card over the whole window, a running stripe and «Finding
// your street…». No menu: the person is not in yet. Testid: loading.
import { say } from "../i18n";
import { Halves, RwScreen } from "../rw";
import { NameCard } from "./Splash";

export function Loading() {
  return (
    <RwScreen name="loading" title={say("app.loading.street")} aside={null} className="rw-entry">
      <Halves>
        <NameCard bare line={null}>
          <div className="rw-run rw-entry-run" />
          <p className="rw-sub rw-entry-tag" role="status" data-testid="loading">{say("app.loading.street")}</p>
        </NameCard>
      </Halves>
    </RwScreen>
  );
}
