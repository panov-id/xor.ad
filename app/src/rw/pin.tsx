// The PIN of the redesign: the dots over one real input, and the pad. The pad's keys keep the names the walks press: pad-0 … pad-9, pad-back.
import type { ReactNode } from "react";
import { label as words, say } from "../i18n";
import { Ico } from "./icons";

/** `value` as typed; `shown`: the digits instead of the dots; `bad`: a wrong PIN shakes. children: the real <input>, laid over the dots unseen. */
export function PinDots({ value, length = 6, shown, bad, children, testid }: { value: string; length?: number; shown?: boolean; bad?: boolean; children?: ReactNode; testid?: string }) {
  return (
    <div className="rw-pin" data-bad={bad ? "" : undefined} data-testid={testid}>
      {Array.from({ length }, (_, i) => (
        <i key={i} aria-hidden="true" data-on={i < value.length ? "" : undefined} data-shown={shown && i < value.length ? "" : undefined}>{shown ? value[i] : null}</i>
      ))}
      {children}
    </div>
  );
}

/** 1–9, then `first` (the eye, the paper code: a <Key>), 0 and «erase». `tight`: 44 px keys where the screen is short. */
export function Keys({ onKey, off, first, tight }: { onKey: (key: string) => void; off?: boolean; first?: ReactNode; tight?: boolean }) {
  const key = (k: string) => (
    <Key key={k} label={k === "back" ? words("app.pin.back") : k} off={off} onClick={() => onKey(k)} testid={`pad-${k}`}>{k === "back" ? <Ico name="erase" size={24} /> : k}</Key>
  );
  return (
    <div className="rw-keys" role="group" aria-label={say("app.pin.pad")} data-tight={tight ? "" : undefined} data-testid="pin-pad">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(key)}
      {first ?? <span aria-hidden="true" />}
      {key("0")}
      {key("back")}
    </div>
  );
}
export function Key({ label, icon, on, off, onClick, testid, children }: { label: string; icon?: string; on?: boolean; off?: boolean; onClick: () => void; testid?: string; children?: ReactNode }) {
  return (
    <button type="button" className="rw-key" aria-label={label} aria-pressed={on} aria-disabled={off || undefined} data-testid={testid} onClick={() => { if (!off) onClick(); }}>
      {icon ? <Ico name={icon} size={24} /> : children}
    </button>
  );
}
