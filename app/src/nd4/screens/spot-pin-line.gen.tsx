// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 74 (a useful line of the pinned card) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties } from "react";

export function SpotPinLine(p: { text: string }) {
  return (
    <div data-testid="spot-pin-line" style={{ "display": 'flex', "alignItems": 'center', "gap": '8px', "minHeight": '24px' } as CSSProperties}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--text-muted)', "--ifill": 'none', "stroke": 'var(--text-muted)' } as CSSProperties}><circle cx="24" cy="24" r="17" fill="var(--ifill,none)" /><path d="M24 14V24L31 29" /></svg><span style={{ "font": '500 13.5px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.text}</span></div>
  );
}
