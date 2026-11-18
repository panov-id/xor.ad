// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 167 (family game-over-row: 167, 175, 183, 191, 200, 209, 217, 225, 233, 241, 251, 260) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameOverRowScreen(p: { id: string; icon: ReactNode; title: string; line: string; chev: ReactNode; onPick: () => void }) {
  return (
    <div data-nd4="game-over-row" data-nd4-n="167" role="button" tabIndex={0} onClick={p.onPick} data-testid={`over-${p.id}`} className="rise btn" style={{ "--d": '3', "display": 'flex', "alignItems": 'center', "gap": '14px', "minHeight": '56px', "padding": '8px 16px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.icon}<div style={{ "flex": '1', "minWidth": '0', "lineHeight": '1.3' } as CSSProperties}><span style={{ "font": '600 15px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.title}</span><br /><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.line}</span></div>{p.chev}</div>
  );
}
