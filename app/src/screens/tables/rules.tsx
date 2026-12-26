// A game's rules as the redesign shows them: short cards in the side panel of 1440 (the wizard's second step, one's own waiting table) and all of
// them in a sheet. The words are the archive's (screens 161 … 254), the Russian beside them (rules-ru.ts); the page with pictures is Table.tsx's.
import { RULES_EN } from "../../nd4/screens/rules.gen";
import { LANG } from "../../i18n";
import { Button, Sheet } from "../../rw";
import { RULES_RU } from "./rules-ru";

/** The words of one set, «chess.short» or «chess.full», in the person's language, else in English. */
export const rulesWords = (key: string): readonly string[] => (LANG === "ru" ? RULES_RU : RULES_EN)[key] ?? RULES_EN[key] ?? [];

/** The title and the line «2 players · 10–60 min», then the rules in pairs: a head and what it says. */
export function rulesOf(game: string, of = rulesWords): { title: string; note: string; all: string; parts: [string, string][] } {
  const short = of(`${game}.short`), full = of(`${game}.full`);
  const parts: [string, string][] = [];
  for (let i = 3; i + 1 < full.length; i += 2) parts.push([full[i], full[i + 1]]);
  return { title: short[0] ?? "", note: full[2] ?? "", all: full[0] ?? "", parts };
}

export function RulesCards({ game, max }: { game: string; max?: number }) {
  return <>{rulesOf(game).parts.slice(0, max).map(([head, words]) => <div key={head} className="rw-tables-rule"><h3 className="rw-h3">{head}</h3><p className="rw-sub">{words}</p></div>)}</>;
}

/** The side panel: the title, four cards, and the way to all of them. */
export function RulesAside({ game, onAll }: { game: string; onAll: () => void }) {
  const r = rulesOf(game);
  return (
    <>
      <h2 className="rw-h2">{r.title}</h2>
      <p className="rw-sub">{r.note}</p>
      <RulesCards game={game} max={4} />
      <Button kind="soft" icon="doc" className="rw-tables-low" onClick={onAll} data-testid="rules-all">{r.all}</Button>
    </>
  );
}

export function RulesSheet({ game, onClose }: { game: string; onClose: () => void }) {
  const r = rulesOf(game);
  return <Sheet title={r.title} onClose={onClose} testid="rules-sheet" size="l"><p className="rw-sub">{r.note}</p><RulesCards game={game} /></Sheet>;
}
