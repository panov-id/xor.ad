// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-tablet.html screen 114 (family chat-stickers: 114) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function ChatStickersScreenTablet(p: { title: string; onClose: () => void; items: ReactNode }) {
  return (
    <><div data-nd4="chat-stickers" data-nd4-n="114" aria-hidden="true" onClick={p.onClose} data-testid="stickers-veil" style={{ "position": 'absolute', "inset": '0', "zIndex": '20', "background": 'color-mix(in srgb,var(--kit-ebe5da, #ebe5da) 45%,transparent)', "WebkitBackdropFilter": 'blur(6px)', "backdropFilter": 'blur(6px)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}></div><div role="dialog" aria-label={p.title} data-testid="chat-stickers" className="wpop" style={{ "position": 'absolute', "inset": '0', "margin": 'auto', "height": 'fit-content', "width": 'min(440px,calc(100% - 24px))', "zIndex": '21', "borderRadius": '30px', "padding": '24px', "background": 'var(--kit-fbf8f3, #fbf8f3)', "boxShadow": '0 30px 60px -24px rgba(40,30,20,.5)' } as CSSProperties}><span style={{ "font": '600 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)', "display": 'block', "margin": '0 2px 10px' } as CSSProperties}>{p.title}</span><div style={{ "display": 'grid', "gridTemplateColumns": 'repeat(4,1fr)', "gap": '8px' } as CSSProperties}>{p.items}</div></div></>
  );
}
