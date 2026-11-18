// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 104 (family solo-pill: 104) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function SoloPillScreen(p: { icon: ReactNode; line: string; seats: string; seatsIcon: ReactNode }) {
  return (
    <div data-nd4="solo-pill" data-nd4-n="104" role="status" data-testid="solo-pill" className="rise" style={{ "--d": '0', "display": 'flex', "alignItems": 'center', "gap": '10px', "height": '52px', "padding": '0 8px 0 14px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}>{p.icon}<span style={{ "flex": '1', "minWidth": '0', "font": '600 13.5px Golos Text', "color": 'var(--text)', "whiteSpace": 'nowrap', "overflow": 'hidden', "textOverflow": 'ellipsis' } as CSSProperties}>{p.line}</span><span style={{ "height": '34px', "padding": '0 12px', "borderRadius": '17px', "background": 'var(--kit-f0d9cd, #f0d9cd)', "display": 'inline-flex', "alignItems": 'center', "gap": '6px', "font": '600 12.5px Golos Text', "color": 'var(--accent)' } as CSSProperties}>{p.seatsIcon}{p.seats}</span></div>
  );
}
