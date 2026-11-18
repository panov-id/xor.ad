// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 269 (family ad-box: 269) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function AdBoxScreen(p: { ad?: { id: string; title: string; place: string; size: string; height: string; width: string } }) {
  return (
    <>{p.ad && (<div data-nd4="ad-box" data-nd4-n="269" className="rise" data-ad={p.ad.id} style={{ "--d": '5', "width": p.ad.width, "maxWidth": '100%', "height": p.ad.height, "margin": '0 auto', "borderRadius": '18px', "border": '1.6px dashed color-mix(in srgb,var(--accent) 60%,transparent)', "background": 'repeating-linear-gradient(135deg,color-mix(in srgb,var(--accent) 6%,transparent) 0 10px,transparent 10px 20px)', "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "justifyContent": 'center', "gap": '3px', "textAlign": 'center', "flex": 'none' } as CSSProperties}><span style={{ "font": '700 11px Golos Text', "letterSpacing": '.08em', "textTransform": 'uppercase', "color": 'var(--accent)' } as CSSProperties}>{p.ad.title}</span><span style={{ "font": '600 12.5px Golos Text', "color": 'var(--text)' } as CSSProperties}>{p.ad.place}</span><span style={{ "font": '500 11.5px Golos Text', "color": 'var(--text-muted)' } as CSSProperties}>{p.ad.size}</span></div>)}</>
  );
}
