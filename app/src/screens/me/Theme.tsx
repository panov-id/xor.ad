// w4_theme «Look» (owner 2026-10-30), the redesign's me-theme (T-090.10): style — four stone themes; when — by the sun, day, night;
// accent — eight gems, with the like and a phrase's life under them in the picked one; and the row that opens the language. Every pick is
// kept on this device (brands/sosed/theme.ts) and put on <html> at once.
// Testids: theme-<id>, when-<id>, accent-<id>, theme-lang, theme-back.
import { useState } from "react";
import { label, LANG, nameOf, say } from "../../i18n";
import { Card, Fill, Ico, Life, Line, Row, Seg, Top } from "../../rw";
import {
  type Accent, ACCENTS, applyTheme, type Choice, readAccent, readChoice, readWhen, saveAccent, saveChoice, saveWhen,
  THEMES, type When, WHENS,
} from "../../brands/sosed/theme";
import { MeHelp } from "./look";
import { MeScreen } from "./MeList";

export function Theme({ onBack, onLang }: { onBack: () => void; onLang: () => void }) {
  const [theme, setTheme] = useState<Choice>(() => readChoice());
  const [when, setWhen] = useState<When>(() => readWhen());
  const [accent, setAccent] = useState<Accent>(() => readAccent());
  const pick = <T,>(save: (v: T) => void, set: (v: T) => void) => (v: T) => { save(v); applyTheme(); set(v); };
  const title = say("app.theme.title");
  return (
    <MeScreen name="theme" title={title}>
      <Top title={title} note={[say("app.theme.style"), say("app.theme.accent"), say("web.lang.title")].join(", ").toLocaleLowerCase(LANG)} onBack={onBack} backTestid="theme-back" col>
        <MeHelp title={title} lines={[["device", say("app.theme.kept")]]} />
      </Top>
      <Fill mid col>
        <p className="rw-lbl">{label("app.theme.style")}</p>
        <div className="rw-me-styles" role="radiogroup" aria-label={label("app.theme.style")}>
          {/* a theme's own colours are in the tokens by .k-swatch alone (tokens/kit.css) */}
          {THEMES.map((t) => (
            <button key={t} type="button" className="rw-me-style" role="radio" aria-checked={t === theme} onClick={() => pick(saveChoice, setTheme)(t)} data-testid={`theme-${t}`}>
              <i className="k-swatch rw-me-swatch" data-swatch={t} aria-hidden="true" />{say(`app.theme.${t}`)}
            </button>
          ))}
        </div>
        <p className="rw-lbl">{label("app.theme.when")}</p>
        <Seg label={label("app.theme.when")} value={when} onPick={pick(saveWhen, setWhen)} choices={WHENS.map((w) => ({ value: w, label: say(`app.theme.when_${w}`), testid: `when-${w}` }))} />
        <p className="rw-lbl">{label("app.theme.accent")}</p>
        <Card>
          <div className="rw-me-gems" role="radiogroup" aria-label={label("app.theme.accent")}>
            {ACCENTS.map((a) => (
              <button key={a} type="button" className="rw-me-gem" role="radio" aria-checked={a === accent} onClick={() => pick(saveAccent, setAccent)(a)} data-testid={`accent-${a}`}>
                <i style={{ background: `var(--gem-${a})` }} aria-hidden="true">{a === accent && <Ico name="check" size={20} />}</i>{say(`app.accent.${a}`)}
              </button>
            ))}
          </div>
          <Line aria-hidden="true"><span className="rw-me-like"><span className="rw-wave"><Ico name="hand" size={24} /></span></span><span className="rw-grow"><Life left={0.6} wide /></span></Line>
        </Card>
        <Row card className="rw-me-slim" icon="lang" title={say("web.lang.title")} value={nameOf(LANG)} go onClick={onLang} data-testid="theme-lang" />
      </Fill>
    </MeScreen>
  );
}
