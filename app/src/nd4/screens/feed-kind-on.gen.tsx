// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 33 (family feed-kind-on: 33) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function FeedKindOnScreen(p: { label: string; testid: string; onPick?: () => void }) {
  return (
    <span data-nd4="feed-kind-on" data-nd4-n="33" role="button" tabIndex={0} onClick={p.onPick} aria-pressed={true} aria-disabled={p.onPick ? undefined : true} data-testid={p.testid} className="btn" style={{ "height": '34px', "padding": '0 15px', "borderRadius": '17px', "display": 'inline-flex', "alignItems": 'center', "font": '600 13px Golos Text', "flex": 'none', "background": 'var(--accent)', "color": 'var(--kit-ffffff-3afbad, #ffffff)', "boxShadow": 'var(--kit-d-9abf81)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.label}</span>
  );
}
