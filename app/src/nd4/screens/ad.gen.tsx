// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-{phone,tablet,laptop}.html screens 263 (the slot), 261 (the sponsored tile) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, KeyboardEvent } from "react";

export function AdSlot(p: { ad?: { id: string; title: string; place: string; size: string; height: string } }) {
  return (
    <>{p.ad && (
    <div className="rise" data-ad={p.ad.id} style={{ "--d": '5', "width": '100%', "height": p.ad.height, "margin": '0 auto', "borderRadius": '18px', "border": '1.6px dashed color-mix(in srgb,var(--accent) 60%,transparent)', "background": 'repeating-linear-gradient(135deg,color-mix(in srgb,var(--accent) 6%,transparent) 0 10px,transparent 10px 20px)', "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "justifyContent": 'center', "gap": '3px', "textAlign": 'center', "flex": 'none' } as CSSProperties}><span style={{ "font": '700 11px Golos Text', "letterSpacing": '.08em', "textTransform": 'uppercase', "color": 'var(--accent)' } as CSSProperties}>{p.ad.title}</span><span style={{ "font": '600 12.5px Golos Text', "color": 'var(--text)' } as CSSProperties}>{p.ad.place}</span><span style={{ "font": '500 11.5px Golos Text', "color": 'var(--text-muted)' } as CSSProperties}>{p.ad.size}</span></div>
    )}</>
  );
}

export function AdNative(p: { sponsored: string; slot: string; text: string; note: string }) {
  return (
    <article className="tile" data-testid="ad-native" data-ad="feed-native" style={{ "borderRadius": '24px', "padding": '13px 16px 16px', "display": 'flex', "flexDirection": 'column', "gap": '8px', "border": '1.6px dashed color-mix(in srgb,var(--accent) 60%,transparent)', "background": 'var(--kit-fbf8f3, #fbf8f3)' } as CSSProperties}><div style={{ "display": 'flex', "justifyContent": 'space-between', "alignItems": 'center' } as CSSProperties}><span style={{ "font": '700 12px/1.25 Golos Text,serif', "color": 'var(--accent)' } as CSSProperties}>{p.sponsored}</span><span style={{ "font": '500 11.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.slot}</span></div><p style={{ "margin": '0', "font": "500 19px/1.22 'Source Serif 4',serif", "color": 'var(--text)', "letterSpacing": '-.005em' } as CSSProperties}>{p.text}</p><span style={{ "font": '500 11.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.note}</span></article>
  );
}
