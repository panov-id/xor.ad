// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 87 (the table's «…» sheet, its tiles and three icons) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";

export function TableTile(p: { label: string; icon: ReactNode; testid: string; danger: boolean; onPick: () => void }) {
  return (
    <><span role="button" tabIndex={0} onClick={p.onPick} data-testid={p.testid} data-danger={p.danger ? '' : undefined} className="btn" style={{ "flex": '1', "height": '84px', "borderRadius": '20px', "background": p.danger ? 'var(--kit-f0d9cd, #f0d9cd)' : 'linear-gradient(155deg,@fbf8f3,@f7f3ec 55%,@f2ece2)', "boxShadow": p.danger ? 'none' : 'inset 1px 1px 0 var(--kit-a255-255-255-95, rgba(255,255,255,.95)),inset -1px -1px 0 var(--kit-a80-60-30-05, rgba(80,60,30,.05)),0 1px 2px var(--kit-a80-60-30-06, rgba(80,60,30,.06)),0 10px 22px -14px var(--kit-a80-60-30-35, rgba(80,60,30,.35))', "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "justifyContent": 'center', "gap": '8px', "font": '600 13.5px Golos Text', "color": p.danger ? 'var(--accent)' : 'var(--text)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.icon}{p.label}</span></>
  );
}

export const TABLE_PASS_ICON = <><svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--kit-2a2926-d5c71e, #2a2926)', "--ifill": 'none', "stroke": 'var(--kit-2a2926-d5c71e, #2a2926)' } as CSSProperties}><path d="M7 12L22 24L7 36Z" fill="currentColor" stroke="none" /><path d="M22 12L37 24L22 36Z" fill="currentColor" stroke="none" /><path d="M42 11V37" /></svg></>;
export const TABLE_GIVEUP_ICON = <><svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--kit-2a2926-d5c71e, #2a2926)', "--ifill": 'none', "stroke": 'var(--kit-2a2926-d5c71e, #2a2926)' } as CSSProperties}><path d="M11 42V7" /><path d="M11 9H37L32 17L37 25H11" fill="var(--ifill,none)" /></svg></>;
export const TABLE_LEAVE_ICON = <><svg aria-hidden="true" width="26" height="26" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M10 43V7H30V43" fill="var(--ifill,none)" /><path d="M30 13H38V43H6" /><circle cx="24" cy="26" r="2.6" fill="currentColor" stroke="none" /></svg></>;

export function TableMore87(p: { title: string; wide: ReactNode; rest: ReactNode }) {
  return (
    <div data-testid="table-menu"><div><span style={{ "font": '600 15px/1.25 Golos Text,serif', "color": 'var(--text-muted)', "display": 'block', "margin": '0 2px 12px' } as CSSProperties}>{p.title}</span><div style={{ "display": 'flex', "flexDirection": 'column', "gap": '8px' } as CSSProperties}><div style={{ "display": 'flex', "gap": '8px' } as CSSProperties}>{p.wide}</div><div style={{ "display": 'flex', "gap": '8px' } as CSSProperties}>{p.rest}</div></div></div></div>
  );
}
