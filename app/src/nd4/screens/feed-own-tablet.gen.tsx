// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-tablet.html screen 36 (the checking tile) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, KeyboardEvent } from "react";

const pressKey = (e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } };

export function FeedOwnTablet(p: { id?: string; lang?: string; status: string; text: string; fs: string; onOpen: () => void }) {
  return (
    <article role="button" tabIndex={0} onClick={p.onOpen} onKeyDown={pressKey} data-testid="sent" data-state="checking" data-id={p.id} lang={p.lang} className="tile rise" style={{ "--d": '0', "borderRadius": '24px', "padding": '13px 16px 16px', "display": 'flex', "flexDirection": 'column', "gap": '8px', "background": 'transparent', "boxShadow": 'inset 0 0 0 1.6px color-mix(in srgb,var(--accent) 55%,transparent)', "outline": '1.6px dashed transparent' } as CSSProperties}><div style={{ "display": 'flex', "alignItems": 'center', "gap": '6px', "minHeight": '22px' } as CSSProperties}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M12 7H36M12 41H36" /><path d="M15 7C15 18 33 18 33 24S15 30 15 41H33C33 30 15 30 15 24S33 18 33 7Z" fill="var(--ifill,none)" /></svg><span data-testid="sent-status" style={{ "font": '600 13px Golos Text', "color": 'var(--accent)' } as CSSProperties}>{p.status}</span></div><p data-testid="sent-text" style={{ "margin": '0', "font": `500 ${p.fs}/1.22 'Source Serif 4',serif`, "color": 'var(--text)', "letterSpacing": '-.01em', "opacity": '.75' } as CSSProperties}>{p.text}</p></article>
  );
}
