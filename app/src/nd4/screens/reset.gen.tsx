// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-phone.html screen 147 (start over: the head, what goes, the PIN prompt of the phone; the same at 820 and 1440) by scripts/design/nd4-extract.py; do not edit
import type { CSSProperties, ReactNode } from "react";

export function ResetRow(p: { d: number; icon: ReactNode; name: string; meta: string; warn: boolean; testid?: string; aria?: string }) {
  return (
    <><div className="rise" data-testid={p.testid} aria-label={p.aria} style={{ "--d": p.d, "display": 'flex', "alignItems": 'center', "gap": '14px', "minHeight": '56px', "padding": '8px 16px', "borderRadius": '18px', "background": 'var(--kit-d-5521ec)', "boxShadow": 'var(--kit-d-35596e)' } as CSSProperties}>{p.icon}<div style={{ "flex": '1', "minWidth": '0', "lineHeight": '1.3' } as CSSProperties}><span style={{ "font": '600 15px/1.25 Golos Text,serif', "color": p.warn ? 'var(--accent)' : 'var(--text)' } as CSSProperties}>{p.name}</span></div><span style={{ "font": '500 14px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.meta}</span></div></>
  );
}

export const RESET_ICON_PHRASES = <><svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--text)', "--ifill": 'none', "stroke": 'var(--text)' } as CSSProperties}><path d="M8 9H40V31H22L13 39V31H8Z" fill="var(--ifill,none)" /><path d="M15 18H33M15 24H26" /></svg></>;
export const RESET_ICON_TALKS = <><svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--text)', "--ifill": 'none', "stroke": 'var(--text)' } as CSSProperties}><path d="M7 10H33V28H17L9 35V28H7Z" fill="var(--ifill,none)" /><path d="M33 17H41V34H39V40L32 34H22V28" /></svg></>;
export const RESET_ICON_PAPER = <><svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M11 5H30L38 13V43H11Z" fill="var(--ifill,none)" /><path d="M29 5V14H38" /><path d="M17 23H32M17 30H32M17 37H25" /></svg></>;

export function ResetBody147(p: { title: string; lineA: string; lineB: string; rows: ReactNode }) {
  return (
    <div data-testid="reset-warning" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}><div style={{ "display": 'flex', "alignItems": 'center', "gap": '12px' } as CSSProperties}><svg aria-hidden="true" width="34" height="34" viewBox="0 0 48 48" fill="none" strokeWidth="2.164705882352941" strokeLinecap="round" strokeLinejoin="round" style={{ "flex": 'none', "display": 'block', "color": 'var(--accent)', "--ifill": 'none', "stroke": 'var(--accent)' } as CSSProperties}><path d="M10 14H38M19 14V9H29V14" /><path d="M13 14L15 40H33L35 14" fill="var(--ifill,none)" /></svg><p role="heading" aria-level={2} style={{ "margin": '0', "font": "600 26px/1.22 'Source Serif 4',serif", "letterSpacing": '-.005em', "color": 'var(--kit-2a2926-d5c71e, #2a2926)' } as CSSProperties}>{p.title}</p></div><span style={{ "font": '500 15px/1.25 Golos Text,serif', "color": 'var(--text-muted)', "display": 'block', "lineHeight": '1.45' } as CSSProperties}>{p.lineA}<br />{p.lineB}</span><div style={{ "display": 'flex', "flexDirection": 'column', "gap": '8px' } as CSSProperties}>{p.rows}</div></div>
  );
}

/** 820 and 1440: the head and rows on one side, the PIN in its own card (under them at 820, beside them at 1440). */
export const RESET_WIDE: Record<"tablet" | "laptop", { outer: CSSProperties; left: CSSProperties; card: CSSProperties; prompt: CSSProperties }> = {
  tablet: { outer: { "flex": '1', "minHeight": '0', "display": 'flex', "flexDirection": 'column', "gap": '28px', "alignItems": 'center', "justifyContent": 'center' } as CSSProperties, left: { "width": '460px', "display": 'flex', "flexDirection": 'column', "gap": '16px', "justifyContent": 'center' } as CSSProperties, card: { "width": '460px', "flex": 'none', "display": 'flex', "flexDirection": 'column', "justifyContent": 'center', "gap": '22px', "padding": '24px', "borderRadius": '24px', "background": 'var(--kit-fffdf9, #fffdf9)', "boxShadow": 'inset 0 0 0 1px var(--kit-ebe3d6, #ebe3d6)' } as CSSProperties, prompt: { "font": '600 15px/1.25 Golos Text,serif', "color": 'var(--text)', "display": 'block', "textAlign": 'center' } as CSSProperties },
  laptop: { outer: { "flex": '1', "minHeight": '0', "display": 'flex', "gap": '56px', "alignItems": 'center', "justifyContent": 'center' } as CSSProperties, left: { "flex": '1', "minWidth": '0', "maxWidth": '440px', "display": 'flex', "flexDirection": 'column', "gap": '16px', "justifyContent": 'center' } as CSSProperties, card: { "width": '420px', "flex": 'none', "display": 'flex', "flexDirection": 'column', "justifyContent": 'center', "gap": '22px', "padding": '24px', "borderRadius": '24px', "background": 'var(--kit-fffdf9, #fffdf9)', "boxShadow": 'inset 0 0 0 1px var(--kit-ebe3d6, #ebe3d6)' } as CSSProperties, prompt: { "font": '600 15px/1.25 Golos Text,serif', "color": 'var(--text)', "display": 'block', "textAlign": 'center' } as CSSProperties },
};

export function ResetPrompt(p: { text: string }) {
  return (
    <><div style={{ "textAlign": 'center' } as CSSProperties}><span style={{ "font": '600 14.5px/1.25 Golos Text,serif', "color": 'var(--text-muted)' } as CSSProperties}>{p.text}</span></div></>
  );
}
