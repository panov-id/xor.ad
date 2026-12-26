// The language list of the splash (state «lang») and of «Me → Language»: one column of 48 px rows, the language's name in
// itself, the chosen one lit with a check. Arrows, Home and End move between rows, Tab and Enter work as on any button.
// Splash: a plain list (aria-current); the picker: radios inside the generated radiogroup (aria-checked).
// Testids: <testid> on the list (when given), lang-<code> on each row.
import type { KeyboardEvent } from "react";
import { listed, nameOf } from "../i18n";
import { Ico } from "../rw/icons";

const move = (e: KeyboardEvent<HTMLUListElement>) => {
  const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
  const rows = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
  const at = rows.indexOf(document.activeElement as HTMLButtonElement);
  if (at < 0) return;
  const to = e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : keys[e.key] !== undefined ? at + keys[e.key] : -1;
  if (to < 0 || to >= rows.length) return;
  e.preventDefault();
  rows[to].focus();
};

export function LangList({ current, onPick, radio, testid, only }: { current: string; onPick: (lang: string) => void; radio?: boolean; testid?: string; only?: string[] }) {
  // the splash's: a grid of buttons, the chosen one filled and two columns wide (tokens and rw-entry.css)
  if (!radio) {
    return (
      <ul className="rw-entry-langs" data-testid={testid} onKeyDown={move}>
        {listed().map((lang) => (
          <li key={lang}>
            <button type="button" className="rw-entry-lang" lang={lang} aria-current={lang === current ? "true" : undefined} data-testid={`lang-${lang}`} onClick={() => onPick(lang)}>
              <span>{nameOf(lang)}</span>{lang === current && <Ico name="check" size={22} line={3.4} />}
            </button>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="k-langs" role={radio ? "presentation" : undefined} data-testid={testid} onKeyDown={move}>
      {listed().filter((l) => !only || only.includes(l)).map((lang) => {
        const on = lang === current;
        return (
          <li key={lang} role={radio ? "presentation" : undefined}>
            <button type="button" className="k-lang" lang={lang} role={radio ? "radio" : undefined} aria-checked={radio ? on : undefined}
              aria-current={!radio && on ? "true" : undefined} data-on={on ? "" : undefined} data-testid={`lang-${lang}`} onClick={() => onPick(lang)}>
              <span>{nameOf(lang)}</span>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={on ? 3.4 : 2.6} strokeLinecap="round" strokeLinejoin="round" opacity={on ? 1 : 0.45}>
                {on ? <path d="M10 25L20 35L38 14" /> : <circle cx="24" cy="24" r="16" />}
              </svg>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
