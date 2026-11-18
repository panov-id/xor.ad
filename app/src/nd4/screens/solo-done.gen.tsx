// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 105 (family solo-done: 105) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function SoloDoneScreen(p: { icon: ReactNode; title: string; line: string }) {
  return (
    <div data-nd4="solo-done" data-nd4-n="105" role="status" data-testid="solo-done" className="rise" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '12px', "height": '60px', "padding": '0 16px', "borderRadius": '20px', "background": 'linear-gradient(145deg,var(--kit-d0714d, #d0714d),var(--accent) 55%,var(--kit-b0563a, #b0563a))' } as CSSProperties}>{p.icon}<span style={{ "flex": '1', "font": '600 15.5px Golos Text', "color": '#fff' } as CSSProperties}>{p.title}</span><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'rgba(255,255,255,.85)' } as CSSProperties}>{p.line}</span></div>
  );
}
