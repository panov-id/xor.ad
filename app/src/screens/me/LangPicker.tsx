// "Me → Language", docs/newdesign4 screen 129 `lang`: the archive's markup as is (nd4/screens/me-lang*.gen.tsx and the tile me-lang-tile*.gen.tsx,
// made by scripts/design/nd4-extract.py); this file gives the data. The splash's list (the same rows, the same keep); a pick other than
// the page's language reloads it in the new one (i18n.ts keep). The second line of a tile is the language's name in the page's language.
// Testids: lang-<code>, lang-list, lang-go, lang-back.
import { useContext, useState } from "react";
import { keep, LANG, listed, nameOf, say } from "../../i18n";
import { useDrawing } from "../../nd4/drawing";
import { MeLangScreen } from "../../nd4/screens/me-lang.gen";
import { MeLangScreenLaptop } from "../../nd4/screens/me-lang-laptop.gen";
import { MeLangScreenTablet } from "../../nd4/screens/me-lang-tablet.gen";
import { MeLangTileScreen } from "../../nd4/screens/me-lang-tile.gen";
import { MeLangTileScreenLaptop } from "../../nd4/screens/me-lang-tile-laptop.gen";
import { MeLangTileScreenTablet } from "../../nd4/screens/me-lang-tile-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { InPane } from "./parts";

const inPage = (lang: string): string => { try { return new Intl.DisplayNames([LANG], { type: "language" }).of(lang) ?? lang; } catch { return lang; } };

export function LangPicker({ onBack }: { onBack: () => void }) {
  const [pick, setPick] = useState(LANG);
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  const Screen = wide === "laptop" ? MeLangScreenLaptop : wide === "tablet" ? MeLangScreenTablet : MeLangScreen;
  const Tile = wide === "laptop" ? MeLangTileScreenLaptop : wide === "tablet" ? MeLangTileScreenTablet : MeLangTileScreen;
  return (
    <main className="k-screen nd-screen" data-screen="lang" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="lang-back" onBack={onBack} title={say("web.lang.title")} listLabel={say("web.lang.title")}
        list={listed().map((lang, i) => <Tile key={lang} on={lang === pick} off={lang !== pick} d={i % 9} lang={lang} testid={`lang-${lang}`} native={nameOf(lang)} other={inPage(lang)} onPick={() => setPick(lang)} />)}
        // lang.svg: a pick first, then the check confirms (and reloads in the new language)
        doneText={say("app.reg.done")} doneLabel={nameOf(pick)} onDone={() => { if (keep(pick)) onBack(); }} />
    </main>
  );
}
