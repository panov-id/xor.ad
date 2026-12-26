// The redesign's me-notifications (T-090.10; newdesign4 133 `notif-settings`): four switches and the quiet hours. The node keeps no
// per-identity settings (BACKEND_GAPS 133), so the choice stays on this device (notif-logic.ts) and nothing sends by it yet.
// Address /me/notifications. Testids: notif-row-<i>, notif-quiet-<i>, notif-quiet-label, notif-lock-note, notifications-back.
import { useState } from "react";
import { label, say } from "../../i18n";
import { Fill, Ico, Line, nth, Row, Seg, Top } from "../../rw";
import { NOTIF_KINDS, type NotifKind, QUIET_HOURS, readNotif, writeNotif } from "../notif-logic";
import { MeHelp } from "./look";
import { MeScreen } from "./MeList";

const store = (): Storage | null => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };

export function Notifications({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState(() => readNotif(store()));
  const keep = (next: typeof state) => { setState(next); writeNotif(store(), next); };
  const words: Record<NotifKind, [icon: string, title: string, note: string]> = {
    liked: ["hand", say("app.notif.liked_s"), say("app.notif.liked_sub")],
    messages: ["talks", say("app.notif.messages_s"), say("rw.me.notif_messages")],
    move: ["bell", say("app.tour.game.1.title"), say("app.notif.move_sub")],
    offers: ["offer", say("app.notif.offers_s"), say("rw.me.notif_offers")],
  };
  const title = say("app.notif.s_title");
  return (
    <MeScreen name="notifications" title={title}>
      <Top title={title} onBack={onBack} backTestid="notifications-back" col><MeHelp title={title} lines={[["device", say("app.theme.kept")], ["lock", say("app.notif.lock_note")]]} /></Top>
      <Fill mid col className="rw-me-opts">
        {NOTIF_KINDS.map((k, i) => {
          const [icon, name, note] = words[k];
          return <Row key={k} card className="rw-rise" style={nth(i)} icon={<Ico name={icon} size={28} line={2.8} />} title={name} note={note} on={state.on[k]}
            onClick={() => keep({ ...state, on: { ...state.on, [k]: !state.on[k] } })} data-testid={`notif-row-${i}`} />;
        })}
        <p className="rw-lbl rw-me-over-seg" data-testid="notif-quiet-label">{label("app.notif.quiet")}</p>
        <Seg label={label("app.notif.quiet")} value={state.quiet} onPick={(quiet) => keep({ ...state, quiet })}
          choices={([0, 1, 2] as const).map((i) => ({ value: i, label: QUIET_HOURS[i] ?? say("app.notif.quiet_off"), testid: `notif-quiet-${i}` }))} />
        <Line className="rw-me-lock"><Ico name="lock" size={24} /><p className="rw-sub rw-grow" data-testid="notif-lock-note">{say("app.notif.lock_note")}</p></Line>
      </Fill>
    </MeScreen>
  );
}
