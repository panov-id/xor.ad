// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 91 (family zoom-fit: 91) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function ZoomFitScreen(p: { label: string; onClick: () => void }) {
  return (
    <span data-nd4="zoom-fit" data-nd4-n="91" role="button" tabIndex={0} onClick={p.onClick} aria-label={p.label} data-testid="zoom-fit" className="btn" style={{ "position": 'absolute', "right": '10px', "bottom": '10px', "width": '44px', "height": '44px', "borderRadius": '50%', "background": 'var(--kit-fbf8f3, #fbf8f3)', "boxShadow": '0 6px 16px -6px rgba(40,30,20,.5),inset 0 0 0 1px var(--kit-ebe3d6, #ebe3d6)', "display": 'grid', "placeItems": 'center' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--text)', "--ifill": 'none', "stroke": 'var(--text)' } as CSSProperties}><circle cx="21" cy="21" r="11" /><path d="M29 29L39 39" /></svg><i style={{ "position": 'absolute', "right": '13px', "bottom": '13px', "font": '700 11px Golos Text', "color": 'var(--accent)', "fontStyle": 'normal' } as CSSProperties}>−</i></span>
  );
}
