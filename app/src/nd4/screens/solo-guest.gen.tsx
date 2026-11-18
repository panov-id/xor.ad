// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 107 (family solo-guest: 107) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function SoloGuestScreen(p: { icon: ReactNode; title: string; line: string; no: ReactNode; yes: ReactNode }) {
  return (
    <div data-nd4="solo-guest" data-nd4-n="107" role="dialog" data-testid="solo-guest" className="wpop" style={{ "display": 'flex', "flexDirection": 'column', "gap": '12px', "padding": '16px', "borderRadius": '24px', "background": 'var(--kit-d-5521ec)', "boxShadow": '0 20px 40px -22px rgba(60,40,20,.6)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}><div style={{ "display": 'flex', "alignItems": 'center', "gap": '12px' } as CSSProperties}>{p.icon}<div style={{ "lineHeight": '1.3' } as CSSProperties}><span style={{ "font": '600 16px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.title}</span><br /><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.line}</span></div></div><div style={{ "display": 'flex', "gap": '8px' } as CSSProperties}>{p.no}{p.yes}</div></div>
  );
}
