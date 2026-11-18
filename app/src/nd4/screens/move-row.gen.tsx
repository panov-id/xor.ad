// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 138 (family move-row: 138) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function MoveRowScreen(p: { testid: string; icon: ReactNode; name: string; value: string }) {
  return (
    <div data-nd4="move-row" data-nd4-n="138" data-testid={p.testid} className="rise" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '14px', "minHeight": '56px', "padding": '8px 16px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}>{p.icon}<div style={{ "flex": '1', "minWidth": '0', "lineHeight": '1.3' } as CSSProperties}><span style={{ "font": '600 15px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.name}</span></div><span style={{ "font": '500 14px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.value}</span></div>
  );
}
