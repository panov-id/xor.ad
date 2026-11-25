// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 174 (family game-won: 174) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameWonScreen(p: { testid: string; title: string; line: string; score?: ReactNode }) {
  return (
    <div data-nd4="game-won" data-nd4-n="174" role="status" data-testid={p.testid} className="rise" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '12px', "height": '64px', "padding": '0 16px', "borderRadius": '20px', "background": 'linear-gradient(145deg,var(--kit-d0714d, #d0714d),var(--accent) 55%,var(--kit-b0563a, #b0563a))' } as CSSProperties}><svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": '#fff', "--ifill": 'none' } as CSSProperties}><path d="M24 6L29 18L42 19L32 28L35 41L24 34L13 41L16 28L6 19L19 18Z" fill="var(--ifill,none)" /></svg><div style={{ "flex": '1', "lineHeight": '1.25' } as CSSProperties}><span style={{ "font": '600 16px/1.25 Golos Text,serif', "color": '#fff' } as CSSProperties}>{p.title}</span><br /><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'rgba(255,255,255,.85)' } as CSSProperties}>{p.line}</span></div>{p.score}</div>
  );
}
