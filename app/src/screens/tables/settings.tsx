// Game settings (screens 163 … 255 `<game>-settings`) for the table in hand. What the node gives is drawn: the table's variant (fixed once
// seated), and the two switches the app keeps on this device — «Confirm moves» and «Messages on the board». The archive's time and match rows
// and the sound switch have nothing behind them.
import { say } from "../../i18n";
import { Chip, List, Notice, Row, Stack } from "../../rw";

export function GameSettings({ screen, variant, confirmOn, onConfirm, floatOn, onFloat }: {
  screen: string; variant: string; confirmOn: boolean; onConfirm: () => void; floatOn: boolean; onFloat: () => void;
}) {
  return (
    <Stack gap={24} data-testid={`${screen}-settings`}>
      <Stack gap={8}>
        <h2 className="rw-lbl">{say("app.settings.group")}</h2>
        <div className="rw-chips"><Chip on data-testid="setting-variant">{variant}</Chip></div>
        <Notice icon="info" role="note">{say("app.settings.lock")}</Notice>
      </Stack>
      <Stack gap={8}>
        <h2 className="rw-lbl">{say("app.settings.mine")}</h2>
        <List>
          <Row icon="check" title={say("app.settings.confirm")} note={say("app.settings.confirm_line")} on={confirmOn} onClick={onConfirm} data-testid="switch-confirm" />
          <Row icon="talks" title={say("app.settings.float")} note={say("app.settings.float_line")} on={floatOn} onClick={onFloat} data-testid="switch-float" />
        </List>
      </Stack>
    </Stack>
  );
}
