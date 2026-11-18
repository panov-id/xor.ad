// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 88 (family game-talk-chip: 88) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameTalkChipScreen(p: { id: string; label: string; icon: ReactNode; onPick: () => void }) {
  return (
    <span data-nd4="game-talk-chip" data-nd4-n="88" role="button" tabIndex={0} onClick={p.onPick} data-testid={`talk-chip-${p.id}`} className="btn" aria-label={p.label} style={{ "flex": '1', "height": '42px', "borderRadius": '14px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "display": 'grid', "placeItems": 'center', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.icon}</span>
  );
}
