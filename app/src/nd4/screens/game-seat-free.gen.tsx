// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 172 (family game-seat-free: 172) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameSeatFreeScreen(p: { icon: ReactNode; label: string }) {
  return (
    <div data-nd4="game-seat-free" data-nd4-n="172" data-testid="seat-free" style={{ "flex": '1', "minWidth": '0', "display": 'flex', "alignItems": 'center', "gap": '8px', "height": '52px', "padding": '0 12px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}>{p.icon}<span style={{ "font": '500 13px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.label}</span></div>
  );
}
