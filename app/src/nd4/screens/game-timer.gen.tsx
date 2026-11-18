// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 100 (family game-timer: 100) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameTimerScreen(p: { time: string; left: string; total: string }) {
  return (
    <div data-nd4="game-timer" data-nd4-n="100" role="timer" data-testid="last-minute" className="rise" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '10px' } as CSSProperties}><span style={{ "font": '700 14px/1.25 Golos Text,serif', "color": 'var(--accent)', "fontVariantNumeric": 'tabular-nums' } as CSSProperties}>{p.time}</span><i style={{ "flex": '1', "height": '4px', "borderRadius": '2px', "background": 'var(--kit-eadfd2, #eadfd2)', "overflow": 'hidden' } as CSSProperties}><i style={{ "display": 'block', "width": p.left, "height": '100%', "background": 'var(--accent)' } as CSSProperties}></i></i><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.total}</span></div>
  );
}
