// newdesign4 132 `notif-ask` in the redesign (T-090): a sheet from below, a window from 820 (rw/sheet.tsx), as the place QR's question.
// Opens over everything once, after the first talk both agreed to (App.tsx afterAgreed); «Not now» and the × close it, «Allow» asks the
// browser. The node has no push route (BACKEND_GAPS 132): an allowed browser gets nothing sent yet. Testids: notif-ask, notif-close,
// notif-lead, notif-kind-<i>, notif-note, notif-not-now, notif-allow.
import { useState } from "react";
import { say } from "../i18n";
import { Button, Foot, List, Row, Sheet, Stack } from "../rw";

export function NotifAsk({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const allow = () => {
    if (busy) return;
    setBusy(true);
    const ask = typeof Notification === "undefined" ? Promise.resolve() : Promise.resolve(Notification.requestPermission()).catch(() => {});
    void ask.then(onClose);
  };
  return (
    <Sheet title={say("app.notif.title")} onClose={onClose} closeTestid="notif-close" testid="notif-ask">
      <Stack gap={16} data-screen="notif-ask">
        <p data-testid="notif-lead">{say("app.notif.lead")}</p>
        <List>
          <Row icon="hand" title={say("app.notif.liked")} data-testid="notif-kind-0" />
          <Row icon="talks" title={say("app.notif.messages")} data-testid="notif-kind-1" />
          <Row icon="bell" title={say("app.notif.move")} data-testid="notif-kind-2" />
        </List>
        <p className="rw-sub" data-testid="notif-note">{say("app.notif.ask_note")}</p>
        <Foot>
          <Button kind="soft" onClick={onClose} data-testid="notif-not-now">{say("app.notif.not_now")}</Button>
          <Button wait={busy} onClick={allow} data-testid="notif-allow">{say("app.notif.allow")}</Button>
        </Foot>
      </Stack>
    </Sheet>
  );
}
