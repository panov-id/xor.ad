// The right pane of the desktop with nothing open in it. Beside an old screen: the archive's screen 44 (nd4/screens/empty-panel.gen.tsx) in the
// app's fixed place; `inside`: the same words in the new frame's side panel (rw/screen.tsx), which is the <aside> itself.
import { say } from "../i18n";
import { AdBoxScreen } from "../nd4/screens/ad-box.gen";
import { adFor } from "./ads";
import { EmptyPanel } from "../nd4/screens/empty-panel.gen";
import { Empty } from "../rw/states";

export function EmptyPane({ hint, inside, icon }: { hint: string; inside?: boolean; icon?: string }) {
  const ad = <AdBoxScreen ad={adFor("empty-panel")} />;
  if (inside) return <><Empty icon={icon} title={say("app.pane.nothing")} text={say(hint)} testid="pane-empty" />{ad}</>;
  return (
    <aside className="nd-pane nd-pane-empty" aria-label={say("app.pane.nothing")} data-testid="pane-empty">
      <EmptyPanel title={say("app.pane.nothing")} hint={say(hint)} />
      {ad}
    </aside>
  );
}
