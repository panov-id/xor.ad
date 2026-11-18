// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 172 (family game-wait: 164, 172, 196, 205, 214, 230, 238, 246) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameWaitScreen(p: { icon: ReactNode; title: string; line: string }) {
  return (
    <div data-nd4="game-wait" data-nd4-n="172" role="status" data-testid="table-waiting" className="rise" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '12px', "padding": '12px 14px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}>{p.icon}<div style={{ "flex": '1', "lineHeight": '1.3' } as CSSProperties}><span style={{ "font": '600 15px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.title}</span><br /><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.line}</span></div></div>
  );
}
