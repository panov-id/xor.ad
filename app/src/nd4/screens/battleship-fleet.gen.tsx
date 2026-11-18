// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 249 (family battleship-fleet: 249) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function BattleshipFleetScreen(p: { icon: ReactNode; label: string; on: boolean; onPick: () => void }) {
  return (
    <span data-nd4="battleship-fleet" data-nd4-n="249" role="button" tabIndex={0} onClick={p.onPick} data-testid="fleet-pill" className="btn" aria-pressed={p.on} style={{ "position": 'absolute', "left": '50%', "transform": 'translateX(-50%)', "bottom": '10px', "whiteSpace": 'nowrap', "height": '40px', "padding": '0 14px', "borderRadius": '20px', "display": 'inline-flex', "alignItems": 'center', "gap": '6px', "font": '600 13px Golos Text', "background": 'var(--accent)', "color": '#fff' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.icon}{p.label}</span>
  );
}
