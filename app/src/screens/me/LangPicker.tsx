// "Me → Language", docs/newdesign4 screen 129 `lang`: the archive's frame (nd4/screens/me-lang*.gen.tsx, made by scripts/design/nd4-extract.py);
// the list inside it is screens/LangList.tsx, the one the splash shows (T-082.6: one column of rows, not the archive's tiles); a pick other than
// the page's language reloads it in the new one (i18n.ts keep).
// Testids: lang-<code>, lang-list, lang-go, lang-back.
import { useContext, useState } from "react";
import { keep, LANG, nameOf, say } from "../../i18n";
import { LangList } from "../LangList";
import { useDrawing } from "../../nd4/drawing";
import { MeLangScreen } from "../../nd4/screens/me-lang.gen";
import { MeLangScreenLaptop } from "../../nd4/screens/me-lang-laptop.gen";
import { MeLangScreenTablet } from "../../nd4/screens/me-lang-tablet.gen";
import { Rail, RailTablet } from "../../shell/TabBar";
import { InPane } from "./parts";

export function LangPicker({ onBack }: { onBack: () => void }) {
  const [pick, setPick] = useState(LANG);
  const wide = useDrawing();
  const pane = useContext(InPane);   // at 1440 the page stands in Me's right pane: no second rail
  const Screen = wide === "laptop" ? MeLangScreenLaptop : wide === "tablet" ? MeLangScreenTablet : MeLangScreen;
  return (
    <main className="k-screen nd-screen" data-screen="lang" data-width={wide}>
      {!pane && wide === "laptop" && <Rail active="me" />}
      {!pane && wide === "tablet" && <RailTablet active="me" />}
      <Screen backLabel={say("common.back")} backId="lang-back" onBack={onBack} title={say("web.lang.title")} listLabel={say("web.lang.title")}
        list={<LangList radio current={pick} onPick={setPick} />}
        // lang.svg: a pick first, then the check confirms (and reloads in the new language)
        doneText={say("app.reg.done")} doneLabel={nameOf(pick)} onDone={() => { if (keep(pick)) onBack(); }} />
    </main>
  );
}
