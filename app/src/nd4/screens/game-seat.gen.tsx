// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 89 (family game-seat: 89) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameSeatScreen(p: { testid: string; name: string; line: ReactNode; extra?: ReactNode }) {
  return (
    <div data-nd4="game-seat" data-nd4-n="89" data-testid={p.testid} style={{ "flex": '1', "minWidth": '0', "display": 'flex', "alignItems": 'center', "gap": '10px', "height": '56px', "padding": '0 14px', "borderRadius": '20px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--text)', "--ifill": 'none', "stroke": 'var(--text)' } as CSSProperties}><circle cx="24" cy="16" r="8" fill="var(--ifill,none)" /><path d="M9 41C10 32 17 28 24 28S38 32 39 41" /></svg><div style={{ "lineHeight": '1.25' } as CSSProperties}><span style={{ "font": '600 14.5px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.name}</span><br /><span style={{ "font": '500 12px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.line}</span></div>{p.extra}</div>
  );
}
