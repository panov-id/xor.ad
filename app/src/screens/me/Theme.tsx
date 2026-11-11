// w4_theme «Look» (docs/newdesign4 screen 128 `theme`, owner 2026-10-30): style — four stone themes; when — by the sun,
// day, night; accent — eight gems; and the row that opens the language. The archive's markup as is (nd4/screens/me-theme*.gen.tsx,
// made by scripts/design/nd4-extract.py); this file gives the data. Every pick is kept on this device (brands/sosed/theme.ts) and
// put on <html> at once. The archive draws the stones, the times and the gems in the order of THEMES, WHENS and ACCENTS.
// Testids: theme-<id>, when-<id>, accent-<id>, theme-lang, theme-back.
import { useContext, useState } from "react";
import { LANG, nameOf, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeThemeScreen } from "../../nd4/screens/me-theme.gen";
import { MeThemeScreenLaptop } from "../../nd4/screens/me-theme-laptop.gen";
import { MeThemeScreenTablet } from "../../nd4/screens/me-theme-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import {
  type Accent, ACCENTS, applyTheme, type Choice, readAccent, readChoice, readWhen, saveAccent, saveChoice, saveWhen,
  THEMES, type When, WHENS,
} from "../../brands/sosed/theme";
import { InPane } from "./parts";

export function Theme({ onBack, onLang }: { onBack: () => void; onLang: () => void }) {
  const [theme, setTheme] = useState<Choice>(() => readChoice());
  const [when, setWhen] = useState<When>(() => readWhen());
  const [accent, setAccent] = useState<Accent>(() => readAccent());
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  const pick = <T,>(save: (v: T) => void, set: (v: T) => void) => (v: T) => { save(v); applyTheme(); set(v); };
  const Screen = wide === "laptop" ? MeThemeScreenLaptop : wide === "tablet" ? MeThemeScreenTablet : MeThemeScreen;
  return (
    <main className="k-screen nd-screen" data-screen="theme" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="theme-back" onBack={onBack} title={say("app.theme.title")}
        sub={[say("app.theme.style"), say("app.theme.accent"), say("web.lang.title")].join(", ").toLocaleLowerCase(LANG)}
        styleLabel={say("app.theme.style")} whenLabel={say("app.theme.when")} accentLabel={say("app.theme.accent")}
        themeNames={THEMES.map((t) => say(`app.theme.${t}`))} themeIds={THEMES.map((t) => `theme-${t}`)}
        themeOn={THEMES.map((t) => t === theme)} themeOff={THEMES.map((t) => t !== theme)} onTheme={(i) => () => pick(saveChoice, setTheme)(THEMES[i]!)}
        whenNames={WHENS.map((w) => say(`app.theme.when_${w}`))} whenIds={WHENS.map((w) => `when-${w}`)}
        whenOn={WHENS.map((w) => w === when)} whenOff={WHENS.map((w) => w !== when)} onWhen={(i) => () => pick(saveWhen, setWhen)(WHENS[i]!)}
        accentNames={ACCENTS.map((a) => say(`app.accent.${a}`))} accentIds={ACCENTS.map((a) => `accent-${a}`)}
        accentOn={ACCENTS.map((a) => a === accent)} accentOff={ACCENTS.map((a) => a !== accent)} onAccent={(i) => () => pick(saveAccent, setAccent)(ACCENTS[i]!)}
        langText={say("web.lang.title")} langValue={nameOf(LANG)} onLang={onLang} />
    </main>
  );
}
