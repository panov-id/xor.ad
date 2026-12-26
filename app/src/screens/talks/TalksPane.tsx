// The desktop's right pane (redesign, feed.html aside «talks»: at the right of the feed and of what opens over it): the talks'
// list as the talks' screen draws it (TalksList), read without moving the «new» marks' moment (useInbox, mark false) — the
// person has not looked at the talks' screen. Mounted by the shell at 1440 and up only (shell/App.tsx useWide).
// `inside`: in the new frame's side panel (rw/screen.tsx), which is the <aside> and has the name.
// `held`: the lines read in this tab (App.tsx heldLines); a row takes its last line from them, without it a row says its state.
import type { Client } from "@sdk/client.ts";
import type { Line } from "@platform/chat/chat_state.ts";
import { label } from "../../i18n";
import { type TalksActions, TalksList, useInbox } from "./Inbox";

export function TalksPane({ client, actions, inside, held }: { client: Client; actions: TalksActions; inside?: boolean; held?: Map<string, Line[]> }) {
  const { rows, error, again } = useInbox(client, false);
  const list = <TalksList rows={rows} error={error} actions={actions} onAgain={again} place="beside" held={held} />;
  if (inside) return <div className="rw-talks-side" data-testid="talks-pane"><h2 className="rw-h2">{label("app.talks.title")}</h2>{list}</div>;
  return (
    <aside className="tk-pane" aria-label={label("app.talks.title")} data-testid="talks-pane">
      <h2>{label("app.talks.title")}</h2>
      {list}
    </aside>
  );
}
