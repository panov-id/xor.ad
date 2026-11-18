// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 89 (family game-seat-on: 89) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameSeatOnScreen(p: { testid: string; name: string; line: ReactNode; extra?: ReactNode }) {
  return (
    <div data-nd4="game-seat-on" data-nd4-n="89" data-testid={p.testid} style={{ "flex": '1', "minWidth": '0', "display": 'flex', "alignItems": 'center', "gap": '10px', "height": '56px', "padding": '0 14px', "borderRadius": '20px', "background": 'linear-gradient(145deg,var(--kit-d0714d, #d0714d),var(--accent) 55%,var(--kit-b0563a, #b0563a))' } as CSSProperties}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": '#fff', "--ifill": 'none' } as CSSProperties}><circle cx="24" cy="16" r="8" fill="var(--ifill,none)" /><path d="M9 41C10 32 17 28 24 28S38 32 39 41" /></svg><div style={{ "lineHeight": '1.25' } as CSSProperties}><span style={{ "font": '600 14.5px/1.25 Golos Text,serif', "color": '#fff' } as CSSProperties}>{p.name}</span><br /><span style={{ "font": '500 12px/1.25 Golos Text,serif', "color": 'rgba(255,255,255,.85)' } as CSSProperties}>{p.line}</span></div>{p.extra}</div>
  );
}
