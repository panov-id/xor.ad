// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 163 (family settings-chip: 163) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function SettingsChipScreen(p: { id: string; label: string; onPick: () => void }) {
  return (
    <span data-nd4="settings-chip" data-nd4-n="163" role="radio" aria-checked={false} tabIndex={0} onClick={p.onPick} data-testid={`setting-${p.id}`} className="btn" style={{ "flex": '1 1 auto', "height": '40px', "padding": '0 12px', "borderRadius": '20px', "display": 'inline-flex', "alignItems": 'center', "justifyContent": 'center', "whiteSpace": 'nowrap', "font": '600 13.5px Golos Text', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "color": 'var(--text)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.label}</span>
  );
}
