// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-{phone,tablet,laptop}.html screen 52 by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, KeyboardEvent } from "react";

export function CardBothLine(p: { line: string; name: string }) {
  return (
    <div className="rise" role="status" data-testid="matched" style={{ "--d": '2', "display": 'flex', "alignItems": 'center', "justifyContent": 'center', "gap": '8px', "marginTop": 'auto' } as CSSProperties}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M14 26V13A3 3 0 0 1 20 13V24V9A3 3 0 0 1 26 9V24V11A3 3 0 0 1 32 11V26V17A3 3 0 0 1 38 17V30A13 13 0 0 1 25 43A13 13 0 0 1 12 33L7 25A3 3 0 0 1 12 22Z" fill="var(--ifill,none)" /></svg><span style={{ "font": '500 15px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.line}</span><span style={{ "font": '700 15px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.name}</span></div>
  );
}

export function CardBothTalk(p: { talkText: string; onTalk?: () => void }) {
  return (
    <span role="button" tabIndex={0} onClick={p.onTalk} data-testid="talk" className="cta rise btn" style={{ "--d": '4', "height": '60px', "borderRadius": '22px', "display": 'flex', "alignItems": 'center', "justifyContent": 'center', "gap": '10px', "font": '600 17px Golos Text', "color": '#fff', "background": 'linear-gradient(145deg,var(--kit-d0714d, #d0714d),var(--accent) 55%,var(--kit-b0563a, #b0563a))', "boxShadow": 'inset 1px 1px 0 rgba(255,255,255,.3),0 14px 26px -12px rgba(160,70,40,.8)', "flex": 'none' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": '#fff', "--ifill": 'none' } as CSSProperties}><path d="M7 10H33V28H17L9 35V28H7Z" fill="var(--ifill,none)" /><path d="M33 17H41V34H39V40L32 34H22V28" /></svg>{p.talkText}</span>
  );
}
