// The stand's build only (VITE_STAND=1): the composer drawn as the sheet has it (feed.html stand-composer: the phrase, with friends,
// 1 km, three live phrases left, no place chosen, the talks beside it at 1440); the real send is e2e's. The layers are the app's own: «?»
// opens its sheet over them.
import { useMemo } from "react";
import { label } from "../i18n";
import { LayerStack } from "../shell/layers";
import { PaneShell } from "../shell/pane";
import { talksAt } from "./chat-stand";
import { ComposerPane } from "./Composer";
import { TalksList } from "./talks/Inbox";

const none = () => {};
export function ComposerStand() {
  const rows = useMemo(() => talksAt(Math.floor(Date.now() / 1000), false).filter((r) => r.kind === "chat" && r.state === "open"), []);
  const title = label("app.talks.title");
  const inside = <div className="rw-talks-side"><h2 className="rw-h2">{title}</h2><TalksList rows={rows} error={null} place="beside" actions={{ onOpenMatch: none, onOpenChat: none, onLikes: none }} /></div>;
  return (
    <PaneShell beside={{ label: title, inside, old: null }}>
      <LayerStack base={(
        <ComposerPane
          state={{ text: "Backgammon in the yard tonight?", mode: "company", zone: 1000, limit: 128, live: { left: 3, of: 4 }, busy: false, refused: null }}
          actions={{ onText: none, onMode: none, onZone: none, onSend: none, onBack: none, onPlace: none }}
        />
      )} />
    </PaneShell>
  );
}
