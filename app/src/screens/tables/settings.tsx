// Game settings: the archive's `<game>-settings` screen (nd4/screens/*-settings.gen.tsx) for the table in hand. What the node gives
// is drawn: the table's variant (a table's variant is fixed once seated), and the two switches the app keeps on this device —
// «Confirm moves» and «Messages on the board». The archive's time and match rows and the sound switch have nothing behind them.
import type { ReactNode } from "react";
import { say } from "../../i18n";
import { NdIcon } from "../../shell/NdIcon";
import { BattleshipSettingsScreen } from "../../nd4/screens/battleship-settings.gen";
import { ChapayevSettingsScreen } from "../../nd4/screens/chapayev-settings.gen";
import { CheckersSettingsScreen } from "../../nd4/screens/checkers-settings.gen";
import { ChessSettingsScreen } from "../../nd4/screens/chess-settings.gen";
import { DominoSettingsScreen } from "../../nd4/screens/domino-settings.gen";
import { DotsSettingsScreen } from "../../nd4/screens/dots-settings.gen";
import { DurakSettingsScreen } from "../../nd4/screens/durak-settings.gen";
import { FourSettingsScreen } from "../../nd4/screens/four-settings.gen";
import { HangmanSettingsScreen } from "../../nd4/screens/hangman-settings.gen";
import { PokerSettingsScreen } from "../../nd4/screens/poker-settings.gen";
import { ReversiSettingsScreen } from "../../nd4/screens/reversi-settings.gen";
import { TavliSettingsScreen } from "../../nd4/screens/tavli-settings.gen";
import { SettingsChipOnScreen } from "../../nd4/screens/settings-chip-on.gen";
import { SettingsSwitchOnScreen } from "../../nd4/screens/settings-switch-on.gen";
import { SettingsSwitchScreen } from "../../nd4/screens/settings-switch.gen";

type Body = (p: { group: string; variants: ReactNode; mine: string; switches: ReactNode; lock: string }) => ReactNode;
const SCREENS: Record<string, Body> = {
  dots: DotsSettingsScreen, checkers: CheckersSettingsScreen, chess: ChessSettingsScreen, durak: DurakSettingsScreen,
  hangman: HangmanSettingsScreen, tavli: TavliSettingsScreen, domino: DominoSettingsScreen, chapayev: ChapayevSettingsScreen,
  reversi: ReversiSettingsScreen, four: FourSettingsScreen, battleship: BattleshipSettingsScreen, poker: PokerSettingsScreen,
};

export function GameSettings({ screen, variant, confirmOn, onConfirm, floatOn, onFloat }: {
  screen: string; variant: string; confirmOn: boolean; onConfirm: () => void; floatOn: boolean; onFloat: () => void;
}) {
  const Body = SCREENS[screen];
  if (!Body) return null;
  const row = (id: string, on: boolean, icon: string, title: string, line: string, flip: () => void) => {
    const Switch = on ? SettingsSwitchOnScreen : SettingsSwitchScreen;
    return <Switch key={id} id={id} icon={<NdIcon name={icon} />} title={title} line={line} onFlip={flip} />;
  };
  return (
    <Body group={say("app.settings.group")} mine={say("app.settings.mine")} lock={say("app.settings.lock")}
      variants={<SettingsChipOnScreen id="variant" label={variant} onPick={() => {}} />}
      switches={<>
        {row("confirm", confirmOn, "check", say("app.settings.confirm"), say("app.settings.confirm_line"), onConfirm)}
        {row("float", floatOn, "talks", say("app.settings.float"), say("app.settings.float_line"), onFloat)}
      </>} />
  );
}
