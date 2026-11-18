// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 245 (family battleship-settings: 245) by scripts/design/nd4-extract.py; do not edit
import type { ChangeEvent, CSSProperties, KeyboardEvent, ReactNode } from "react";

export function BattleshipSettingsScreen(p: { group: string; variants: ReactNode; mine: string; switches: ReactNode; lock: string }) {
  return (
    <div data-nd4="battleship-settings" data-nd4-n="245" data-testid="battleship-settings" style={{ "display": 'flex', "flexDirection": 'column', "gap": '9px', "flex": '1', "minHeight": '0', "width": '100%', "boxSizing": 'border-box' } as CSSProperties}><span style={{ "font": '700 11.5px Golos Text', "letterSpacing": '.08em', "textTransform": 'uppercase', "color": 'var(--text-muted)', "padding": '2px 6px 0' } as CSSProperties}>{p.group}</span><div className="rise" style={{ "--d": '1', "display": 'flex', "flexWrap": 'wrap', "gap": '6px' } as CSSProperties}>{p.variants}</div><span style={{ "font": '700 11.5px Golos Text', "letterSpacing": '.08em', "textTransform": 'uppercase', "color": 'var(--text-muted)', "padding": '2px 6px 0' } as CSSProperties}>{p.mine}</span>{p.switches}<div style={{ "marginTop": 'auto' } as CSSProperties}><div className="rise" style={{ "--d": '4', "textAlign": 'center', "font": '500 13px/1.5 Golos Text', "color": 'var(--text-muted)' } as CSSProperties}>{p.lock}</div></div></div>
  );
}
