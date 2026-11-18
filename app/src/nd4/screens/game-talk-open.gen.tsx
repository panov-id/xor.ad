// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 88 (family game-talk-open: 88) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function GameTalkOpenScreen(p: { label: string; icon: ReactNode; onOpen: () => void }) {
  return (
    <span data-nd4="game-talk-open" data-nd4-n="88" role="button" tabIndex={0} onClick={p.onOpen} data-testid="talk-open" className="btn" aria-label={p.label} style={{ "position": 'relative', "width": '44px', "height": '44px', "borderRadius": '50%', "display": 'grid', "placeItems": 'center', "background": 'var(--kit-fbf8f3, #fbf8f3)', "boxShadow": '0 6px 16px -6px rgba(40,30,20,.5),inset 0 0 0 1px var(--kit-ebe3d6, #ebe3d6)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.icon}</span>
  );
}
