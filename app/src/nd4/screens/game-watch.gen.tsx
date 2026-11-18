// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 102 (family game-watch: 102) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameWatchScreen(p: { line: string }) {
  return (
    <div data-nd4="game-watch" data-nd4-n="102" role="status" data-testid="watching" className="rise" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '10px', "padding": '10px 14px', "borderRadius": '16px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M4 24C9 14 16 10 24 10S39 14 44 24C39 34 32 38 24 38S9 34 4 24Z" fill="var(--ifill,none)" /><circle cx="24" cy="24" r="6" /></svg><span style={{ "font": '600 13.5px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.line}</span></div>
  );
}
