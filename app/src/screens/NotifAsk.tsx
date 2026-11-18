// newdesign4 132 `notif-ask`: the archive's markup as is (nd4/screens/notif-ask*.gen.tsx, made by scripts/design/nd4-families/help.py).
// Opens over everything once, after the first talk both agreed to (App.tsx askAfterTalk); «Not now» and the × close it, «Allow» asks the
// browser. The node has no push route (BACKEND_GAPS 132): an allowed browser gets nothing sent yet. Testids: notif-ask, notif-not-now, notif-allow.
import { useState } from "react";
import { say } from "../i18n";
import { useDrawing } from "../nd4/drawing";
import { NotifAskScreen } from "../nd4/screens/notif-ask.gen";
import { NotifAskScreenLaptop } from "../nd4/screens/notif-ask-laptop.gen";
import { NotifAskScreenTablet } from "../nd4/screens/notif-ask-tablet.gen";

export function NotifAsk({ onClose }: { onClose: () => void }) {
  const wide = useDrawing();
  const [busy, setBusy] = useState(false);
  const Screen = wide === "laptop" ? NotifAskScreenLaptop : wide === "tablet" ? NotifAskScreenTablet : NotifAskScreen;
  const allow = () => {
    if (busy) return;
    setBusy(true);
    const ask = typeof Notification === "undefined" ? Promise.resolve() : Promise.resolve(Notification.requestPermission()).catch(() => {});
    void ask.then(onClose);
  };
  return (
    <main className="k-screen nd-screen" data-screen="notif-ask" data-width={wide} data-bare="" role="dialog" aria-modal="true" aria-labelledby="notif-title" data-testid="notif-ask">
      <Screen backLabel={say("app.notif.not_now")} backId="notif-close" onBack={onClose} title={say("app.notif.title")} lead={say("app.notif.lead")}
        kinds={[say("app.notif.liked"), say("app.notif.messages"), say("app.notif.move")]} note={say("app.notif.ask_note")}
        notNowText={say("app.notif.not_now")} onNotNow={onClose} allowText={say("app.notif.allow")} onAllow={allow} busy={busy} />
    </main>
  );
}
