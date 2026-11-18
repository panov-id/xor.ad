// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 101 (family game-stickers: 101) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameStickersScreen(p: { title: string; items: ReactNode }) {
  return (
    <div data-nd4="game-stickers" data-nd4-n="101" role="group" aria-label={p.title} data-testid="stickers" className="wpop" style={{ "position": 'absolute', "left": '10px', "right": '10px', "bottom": '10px', "zIndex": '21', "borderRadius": '30px', "padding": '10px 20px 20px', "background": 'var(--kit-fbf8f3, #fbf8f3)', "boxShadow": '0 -10px 40px -16px rgba(40,30,20,.45)' } as CSSProperties}><i style={{ "display": 'block', "width": '40px', "height": '5px', "borderRadius": '3px', "background": 'var(--text-muted)', "opacity": '.3', "margin": '0 auto 16px' } as CSSProperties}></i><span style={{ "font": '600 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)', "display": 'block', "margin": '0 2px 10px' } as CSSProperties}>{p.title}</span><div style={{ "display": 'grid', "gridTemplateColumns": 'repeat(4,1fr)', "gap": '8px' } as CSSProperties}>{p.items}</div></div>
  );
}
