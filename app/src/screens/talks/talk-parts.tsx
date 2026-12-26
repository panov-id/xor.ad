// What the screens of a talk share in the redesign: the head with the person and what is left of the talk, the strip of quick answers,
// the field with the round «send». Used by Chat.tsx and MatchWaiting.tsx; the looks are screens/rw-talks.css.
import type { ReactNode } from "react";
import { STICKER_SHEET } from "../chat-logic";
import { Ico, Life, Round, Top } from "../../rw";

/** The head of a talk: back, the person, the bar with its words (beside each other from 820, under one another on a phone), the round
 * buttons (children). `left` left out: no bar, the words alone (a talk that is over). */
export function TalkTop({ who, far, left, words, lifeTestid, onBack, backLabel, backTestid, children }: {
  who: ReactNode; far?: ReactNode; left?: number; words?: string; lifeTestid?: string; onBack: () => void; backLabel: string; backTestid: string; children?: ReactNode;
}) {
  return (
    <Top onBack={onBack} backLabel={backLabel} backTestid={backTestid} note={(
      <div className="rw-talks-who">
        <h1 className="rw-h3">{who}{far}</h1>
        {left !== undefined ? <Life left={left} data-testid={lifeTestid}>{words}</Life> : words && <span className="rw-life" data-testid={lifeTestid}>{words}</span>}
      </div>
    )}>{children}</Top>
  );
}

/** The icon of one of the node's stickers (core/sticker.ts): the same in a line and in the sheet of all. */
export const stickerIcon = (id: string): string => STICKER_SHEET.find((s) => s.id === id)?.icon ?? "good";

export type Quick = { id: string; icon: string; label: string; off?: boolean; onPick: () => void; testid: string };
/** The quick answers over the field, in columns of one width. */
export function QuickStrip({ items, testid }: { items: Quick[]; testid?: string }) {
  return (
    <div className="rw-talks-quick" role="list" data-testid={testid}>
      {items.map((q) => (
        <button key={q.id} type="button" role="listitem" className="rw-talks-chip" aria-label={q.label} onClick={q.onPick} disabled={q.off} data-testid={q.testid}><Ico name={q.icon} size={24} /></button>
      ))}
    </div>
  );
}

/** The field and «send». `off`: nothing to send yet; `disabled`: the talk takes no words now. */
export function SayLine({ value, onText, onSend, placeholder, label, sendLabel, off, disabled, testid, sendTestid }: {
  value: string; onText: (text: string) => void; onSend: () => void; placeholder: string; label: string; sendLabel: string; off: boolean; disabled?: boolean; testid: string; sendTestid: string;
}) {
  return (
    <form className="rw-line" data-gap="8" onSubmit={(e) => { e.preventDefault(); if (!off) onSend(); }}>
      <div className="rw-fld rw-grow">
        <input value={value} onChange={(e) => onText(e.target.value)} placeholder={placeholder} aria-label={label} disabled={disabled} data-testid={testid} />
      </div>
      <Round type="submit" kind="main" icon="send" size={24} className="rw-talks-send" label={sendLabel} disabled={disabled || off} data-testid={sendTestid} />
    </form>
  );
}
