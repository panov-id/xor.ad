// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 84 (family new-table-set-off: 84) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function NewTableSetOffScreen(p: { id: string; name: string; note?: string; lang?: string; onPick: () => void }) {
  return (
    <div data-nd4="new-table-set-off" data-nd4-n="84" role="radio" aria-checked={false} tabIndex={0} onClick={p.onPick} lang={p.lang} data-testid={p.id} className="btn" style={{ "flex": '1 1 140px', "borderRadius": '20px', "padding": '14px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "lineHeight": '1.3' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><span style={{ "font": '600 16px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.name}</span>{p.note && (<span><br /><span style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.note}</span></span>)}</div>
  );
}
