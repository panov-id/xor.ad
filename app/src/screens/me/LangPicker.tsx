// "Me → Language", the redesign's me-lang (T-090.10): the list is screens/LangList.tsx (T-082.6: rows, not the archive's tiles), one column
// up to 1440 and two from it; a pick other than the page's language reloads it in the new one (i18n.ts keep). The glass in the head opens a
// field over the list (lang-search.ts): a language is found by its own name, by its name in the page's language, or by its code.
// Testids: lang-<code>, lang-list, lang-go, lang-back, lang-find, lang-search, lang-none.
import { useState } from "react";
import { keep, LANG, languageOf, listed, nameOf, say } from "../../i18n";
import { Button, Empty, Field, Fill, Foot, Round, Top } from "../../rw";
import { LangList } from "../LangList";
import { findLangs } from "./lang-search";
import { MeHelp } from "./look";
import { MeScreen } from "./MeList";

export function LangPicker({ onBack }: { onBack: () => void }) {
  const [pick, setPick] = useState(LANG);
  const [q, setQ] = useState<string | null>(null);   // null: the field is shut and every language is listed
  const shown = findLangs(q ?? "", listed(), nameOf, languageOf);
  const title = say("web.lang.title"), find = say("rw.me.lang_search");
  return (
    <MeScreen name="lang" title={title}>
      <Top title={title} onBack={onBack} backTestid="lang-back" col>
        <MeHelp title={title} lines={[["device", say("app.theme.kept")]]} />
        <Round icon={q === null ? "search" : "close"} label={q === null ? find : say("app.feed.search_close")} aria-expanded={q !== null} onClick={() => setQ(q === null ? "" : null)} data-testid="lang-find" />
      </Top>
      <Fill col>
        {q !== null && <Field label={find} quiet icon="search" value={q} onChange={setQ} placeholder={find} autoComplete="off" autoFocus data-testid="lang-search" />}
        <div className="rw-me-langs" role="radiogroup" aria-label={title} data-testid="lang-list"><LangList radio current={pick} onPick={setPick} only={shown} /></div>
        {shown.length === 0 && <Empty icon="search" title={say("rw.me.lang_none")} testid="lang-none" />}
      </Fill>
      {/* a pick first, then the check confirms (and reloads in the new language) */}
      <Foot col><Button icon="check" aria-label={`${say("app.reg.done")}: ${nameOf(pick)}`} onClick={() => { if (keep(pick)) onBack(); }} data-testid="lang-go">{say("app.reg.done")}</Button></Foot>
    </MeScreen>
  );
}
