// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 33 (family feed-kind-off: 33) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function FeedKindOffScreen(p: { label: string; testid: string; onPick?: () => void }) {
  return (
    <span data-nd4="feed-kind-off" data-nd4-n="33" role="button" tabIndex={0} onClick={p.onPick} aria-pressed={false} aria-disabled={p.onPick ? undefined : true} data-testid={p.testid} className="btn" style={{ "height": '34px', "padding": '0 15px', "borderRadius": '17px', "display": 'inline-flex', "alignItems": 'center', "font": '600 13px Golos Text', "flex": 'none', "background": 'var(--kit-d-d3e596)', "color": 'var(--text)', "boxShadow": 'var(--kit-d-b9438b)', "WebkitBackdropFilter": 'var(--kit-d-3497e0)', "backdropFilter": 'var(--kit-d-3497e0)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.label}</span>
  );
}
