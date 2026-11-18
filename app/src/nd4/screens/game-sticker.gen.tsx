// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 101 (family game-sticker: 101) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameStickerScreen(p: { id: string; label: string; icon: ReactNode; onPick: () => void }) {
  return (
    <span data-nd4="game-sticker" data-nd4-n="101" role="button" tabIndex={0} onClick={p.onPick} data-testid={`sticker-${p.id}`} className="btn" aria-label={p.label} style={{ "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "gap": '6px', "padding": '12px 4px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.icon}<span style={{ "font": '500 11.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.label}</span></span>
  );
}
