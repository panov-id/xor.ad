// newdesign4 133 `notif-settings`: the archive's markup as is (nd4/screens/notif-settings*.gen.tsx, made by scripts/design/nd4-families/help.py):
// four switches and the quiet hours. The node keeps no per-identity settings (BACKEND_GAPS 133), so the choice stays on this device
// (notif-logic.ts) and nothing sends by it yet. Address /me/notifications. Testids: notif-row-<i>, notif-quiet-<i>, notifications-back.
import { useContext, useState } from "react";
import { say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { NotifSettingsScreen } from "../../nd4/screens/notif-settings.gen";
import { NotifSettingsScreenLaptop } from "../../nd4/screens/notif-settings-laptop.gen";
import { NotifSettingsScreenTablet } from "../../nd4/screens/notif-settings-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { NOTIF_KINDS, QUIET_HOURS, readNotif, writeNotif } from "../notif-logic";
import { InPane } from "./parts";

const store = (): Storage | null => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };

export function Notifications({ onBack }: { onBack: () => void }) {
  const wide = useDrawing();
  const pane = useContext(InPane);
  const [state, setState] = useState(() => readNotif(store()));
  const keep = (next: typeof state) => { setState(next); writeNotif(store(), next); };
  const Screen = wide === "laptop" ? NotifSettingsScreenLaptop : wide === "tablet" ? NotifSettingsScreenTablet : NotifSettingsScreen;
  const on = NOTIF_KINDS.map((k) => state.on[k]);
  const subs = [say("app.notif.liked_sub"), say("app.notif.messages_sub"), say("app.notif.move_sub"), say("app.notif.offers_sub")];
  return (
    <main className="k-screen nd-screen" data-screen="notifications" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="notifications-back" onBack={onBack} title={say("app.notif.s_title")}
        kinds={[say("app.notif.liked_s"), say("app.notif.messages_s"), say("app.notif.move_s"), say("app.notif.offers_s")]} subs={subs}
        on={on} off={on.map((v) => !v)} onToggle={(i) => () => keep({ ...state, on: { ...state.on, [NOTIF_KINDS[i]]: !on[i] } })}
        quietLabel={say("app.notif.quiet")} quiet={QUIET_HOURS.map((h) => h ?? say("app.notif.quiet_off"))}
        quietOn={QUIET_HOURS.map((_, i) => state.quiet === i)} quietOff={QUIET_HOURS.map((_, i) => state.quiet !== i)}
        onQuiet={(i) => () => keep({ ...state, quiet: i as 0 | 1 | 2 })} note={say("app.notif.lock_note")} />
    </main>
  );
}
