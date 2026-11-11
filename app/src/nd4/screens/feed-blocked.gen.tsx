// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-{phone,tablet,laptop}.html screen 47 (the toast) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties } from "react";

export function FeedBlocked(p: { text: string }) {
  return (
    <div data-testid="gone" data-why="blocked" className="ktoast" role="status" style={{ "position": 'absolute', "left": '14px', "right": '14px', "bottom": '96px', "zIndex": '9', "display": 'flex', "alignItems": 'center', "gap": '12px', "padding": '14px 14px 16px 18px', "borderRadius": '20px', "background": 'var(--kit-2a2522, #2a2522)', "boxShadow": '0 16px 30px -14px rgba(0,0,0,.55)', "overflow": 'hidden' } as CSSProperties}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": '#fff', "--ifill": 'none' } as CSSProperties}><circle cx="24" cy="24" r="17" /><path d="M12 12L36 36" /></svg><span style={{ "flex": '1', "font": '600 14.5px Golos Text', "color": '#fff', "lineHeight": '1.3', "whiteSpace": 'pre-line' } as CSSProperties}>{p.text}</span></div>
  );
}
