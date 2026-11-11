// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screens 115, 116, 117, 122 (the same at the other widths) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";

export function MenuTile(p: { id: string; mark: ReactNode; text: string; off?: boolean; onOpen?: () => void }) {
  return (
    <span role="button" tabIndex={0} onClick={p.onOpen} aria-disabled={p.off} data-testid={p.id} className="btn" style={{ "flex": '1', "height": '84px', "borderRadius": '20px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "justifyContent": 'center', "gap": '8px', "font": '600 13px Golos Text', "color": 'var(--text)', "textAlign": 'center', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.mark}{p.text}</span>
  );
}

export function SpanTile(p: { id: string; text: string; on: false; onOpen?: () => void }) {
  return (
    <span role="radio" aria-checked={p.on} tabIndex={0} onClick={p.onOpen} data-testid={p.id} className="btn" style={{ "flex": '1', "height": '56px', "borderRadius": '18px', "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "justifyContent": 'center', "font": '600 14px Golos Text', "lineHeight": '1.2', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "color": 'var(--text)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.text}</span>
  );
}

export function SpanTileOn(p: { id: string; text: string; on: true; onOpen?: () => void }) {
  return (
    <span role="radio" aria-checked={p.on} tabIndex={0} onClick={p.onOpen} data-testid={p.id} className="btn" style={{ "flex": '1', "height": '56px', "borderRadius": '18px', "display": 'flex', "flexDirection": 'column', "alignItems": 'center', "justifyContent": 'center', "font": '600 14px Golos Text', "lineHeight": '1.2', "background": 'var(--accent)', "color": '#fff' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>{p.text}</span>
  );
}

export function ChatOffline(p: { text: string }) {
  return (
    <div role="status" data-testid="chat-offline" className="rise" style={{ "--d": '0', "display": 'flex', "alignItems": 'center', "gap": '10px', "padding": '10px 14px', "borderRadius": '16px', "background": 'var(--kit-f0d9cd, #f0d9cd)' } as CSSProperties}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M8 8L40 40" /><path d="M5 18A28 28 0 0 1 17 11M43 18A28 28 0 0 0 26 10M12 25A18 18 0 0 1 20 20M36 25A18 18 0 0 0 32 22M18 32A9 9 0 0 1 28 31" /><circle cx="24" cy="39" r="3" fill="currentColor" stroke="none" /></svg><span style={{ "font": '600 13.5px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.text}</span></div>
  );
}

export function KeysCard(p: { id: string; role?: string; title: string; line?: ReactNode; later?: ReactNode; goId: string; goText: string; busy?: boolean; onGo?: () => void }) {
  return (
    <div role={p.role} data-testid={p.id} className="rise" style={{ "--d": '2', "borderRadius": '22px', "padding": '14px 16px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties}><div style={{ "display": 'flex', "alignItems": 'center', "gap": '12px' } as CSSProperties}><span style={{ "width": '46px', "height": '46px', "borderRadius": '50%', "background": 'var(--kit-f0d9cd, #f0d9cd)', "display": 'grid', "placeItems": 'center' } as CSSProperties}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><circle cx="14" cy="18" r="7" fill="var(--ifill,none)" /><path d="M20 22L35 37M30 32L35 27M33 37L37 33" /><circle cx="34" cy="14" r="5" /></svg></span><div style={{ "lineHeight": '1.3' } as CSSProperties}><span style={{ "font": '600 15.5px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.title}</span>{p.line}</div></div><div className="btnrow" style={{ "display": 'flex', "gap": '8px', "marginTop": '12px' } as CSSProperties}>{p.later}<div style={{ "flex": '1.3', "minWidth": '0', "display": 'flex', "flexDirection": 'column' } as CSSProperties}><span role="button" tabIndex={0} onClick={p.onGo} aria-disabled={p.busy} data-testid={p.goId} className="cta rise btn" style={{ "--d": '0', "height": '48px', "borderRadius": '22px', "display": 'flex', "alignItems": 'center', "justifyContent": 'center', "gap": '10px', "font": '600 17px Golos Text', "color": '#fff', "background": 'linear-gradient(145deg,var(--kit-d0714d, #d0714d),var(--accent) 55%,var(--kit-b0563a, #b0563a))', "boxShadow": 'inset 1px 1px 0 rgba(255,255,255,.3),0 14px 26px -12px rgba(160,70,40,.8)', "flex": 'none' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": '#fff', "--ifill": 'none' } as CSSProperties}><path d="M24 5L39 11V23C39 32 33 39 24 43C15 39 9 32 9 23V11Z" fill="var(--ifill,none)" /><path d="M17 24L22 29L31 19" /></svg>{p.goText}</span></div></div></div>
  );
}
