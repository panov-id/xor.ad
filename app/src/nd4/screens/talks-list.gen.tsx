// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 108 (head, label, offers, a talk's row; tablet and laptop draw the same) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, KeyboardEvent } from "react";

export function TalksHead(p: { help?: () => void; helpLabel?: string }) {
  return (
    <div style={{ "display": 'flex', "alignItems": 'center', "justifyContent": 'space-between', "minHeight": '44px' } as CSSProperties}><span></span>{p.help && (<span role="button" tabIndex={0} onClick={p.help} aria-label={p.helpLabel} data-testid="talks-help" className="btn" style={{ "width": '40px', "height": '40px', "borderRadius": '50%', "flex": 'none', "display": 'grid', "placeItems": 'center', "boxShadow": 'inset 0 0 0 1.4px color-mix(in srgb,var(--text-muted) 55%,transparent)', "font": "600 18px 'Source Serif 4',serif", "color": 'var(--text-muted)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}>?</span>)}</div>
  );
}

export function TalksLabel(p: { text: string }) {
  return (
    <span style={{ "font": '700 11.5px Golos Text', "letterSpacing": '.08em', "textTransform": 'uppercase', "color": 'var(--text-muted)', "padding": '2px 6px 0' } as CSSProperties}>{p.text}</span>
  );
}

export function OfferChipFresh(p: { name: string; label: string; onOpen: () => void }) {
  return (
    <span role="button" tabIndex={0} onClick={p.onOpen} aria-label={p.label} data-testid="open-match" className="rise btn" style={{ "--d": '1', "flex": 'none', "display": 'inline-flex', "alignItems": 'center', "gap": '8px', "height": '44px', "padding": '0 16px 0 12px', "borderRadius": '22px', "background": 'linear-gradient(145deg,var(--kit-d0714d, #d0714d),var(--accent) 55%,var(--kit-b0563a, #b0563a))', "color": '#fff', "font": '600 14.5px Golos Text' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": '#fff', "--ifill": 'none' } as CSSProperties}><path d="M14 26V13A3 3 0 0 1 20 13V24V9A3 3 0 0 1 26 9V24V11A3 3 0 0 1 32 11V26V17A3 3 0 0 1 38 17V30A13 13 0 0 1 25 43A13 13 0 0 1 12 33L7 25A3 3 0 0 1 12 22Z" fill="var(--ifill,none)" /></svg>{p.name}</span>
  );
}

export function OfferChip(p: { name: string; label: string; onOpen: () => void }) {
  return (
    <span role="button" tabIndex={0} onClick={p.onOpen} aria-label={p.label} data-testid="open-match" className="rise btn" style={{ "--d": '2', "flex": 'none', "display": 'inline-flex', "alignItems": 'center', "gap": '8px', "height": '44px', "padding": '0 16px 0 12px', "borderRadius": '22px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)', "color": 'var(--text)', "font": '600 14.5px Golos Text', "WebkitBackdropFilter": 'var(--kit-d-d78043)', "backdropFilter": 'var(--kit-d-d78043)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M14 26V13A3 3 0 0 1 20 13V24V9A3 3 0 0 1 26 9V24V11A3 3 0 0 1 32 11V26V17A3 3 0 0 1 38 17V30A13 13 0 0 1 25 43A13 13 0 0 1 12 33L7 25A3 3 0 0 1 12 22Z" fill="var(--ifill,none)" /></svg>{p.name}</span>
  );
}

export function TalkRow(p: { who: string; meta: string; line: string; fresh: boolean; freshLabel: string; fade?: string; fadeLabel?: string; off?: boolean; current?: "true"; onOpen: () => void }) {
  return (
    <div role="button" tabIndex={p.off ? -1 : 0} onClick={p.onOpen} aria-disabled={p.off} aria-current={p.current} data-testid="open-chat" className="rise btn nd-talk-row" style={{ "--d": '1', "display": 'flex', "alignItems": 'center', "gap": '12px', "padding": '12px 16px', "borderRadius": '22px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)' } as CSSProperties} onKeyDown={(e: KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); (e.currentTarget as HTMLElement).click(); } }}><div style={{ "flex": '1', "minWidth": '0' } as CSSProperties}><div style={{ "display": 'flex', "alignItems": 'baseline', "gap": '8px' } as CSSProperties}><span style={{ "font": '600 15.5px/1.25 Golos Text,serif', "color": 'var(--text)' } as CSSProperties}>{p.who}</span><span data-testid="chat-time" style={{ "font": '500 12.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.meta}</span></div><div data-testid="chat-line" style={{ "font": `${p.fresh ? 600 : 500} 14px/1.35 Golos Text`, "color": p.fresh ? 'var(--text)' : 'var(--text-muted)', "whiteSpace": 'nowrap', "overflow": 'hidden', "textOverflow": 'ellipsis', "marginTop": '2px' } as CSSProperties}>{p.line}</div>{p.fade && (<div style={{ "marginTop": '8px' } as CSSProperties}><i role="img" aria-label={p.fadeLabel} data-testid="chat-ring" style={{ "display": 'block', "height": '2px', "borderRadius": '1px', "background": 'var(--kit-eadfd2, #eadfd2)', "overflow": 'hidden', "marginTop": '-2px' } as CSSProperties}><i style={{ "display": 'block', "height": '100%', "width": p.fade, "background": 'var(--kit-d79a80, #d79a80)' } as CSSProperties}></i></i></div>)}</div>{p.fresh && (<i role="img" aria-label={p.freshLabel} style={{ "width": '10px', "height": '10px', "borderRadius": '50%', "background": 'var(--accent)', "flex": 'none' } as CSSProperties}></i>)}</div>
  );
}
