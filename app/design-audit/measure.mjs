// The design audit's measure (T-082.2a/2b), ONE file for scripts/app-shots/shoot.mjs and scripts/app-walk-lost/walk.mjs:
// both import it from /src/app/design-audit/measure.mjs (the :ro mount of app/ in tests.compose.yml). It lives outside app/src,
// so `vite build` (entry index.html -> src/) never reaches it and tsconfig (include: src) does not see it.
// One record per screen x width: fill, gap, measure, stretched, contrast, touch, overflow, language, size-inconsistency, spacing and the violations
// by the thresholds MEASURE_T. Raw numbers stay in the record. Fixtures (fixtures/<rule>-bad|good.html): runFixtures().
import { writeFileSync as writeJson, readFileSync } from 'node:fs';

// Thresholds. Each is a first pass from the numbers of the 17+21 screens x 4 widths (the report's own `raw` lists carry them);
// the reasons stand beside each value. A screen that fails none of them is not "good", only not caught by these rules.
export const MEASURE_T = {
  // the language picker of the splash (.k-langs, kit.css:190): 17 tiles, row 86px min and 1fr, button height:100% — at 1440x900
  // a tile is far taller than its text. Equal tiles are one defect, so a group of >= 3 same-signature elements counts
  // (a lone tall button, e.g. a text area, is a design choice).
  // element box / what its content needs (text + padding + border). Height 2.5x: the 48px icon buttons / tab cells around a 20px label sit at
  // 2.06-2.42x on every width (a touch target, not a stretch), so 2.5x. The lang tiles are 2.09x at 820, not caught by height, caught by width.
  // Width 3x: the lang tiles are 3.27x at 820, 6.03x at 1440, 8.16x at 1920 (245 -> 452 -> 612px wide for a 75px content), while
  // the fixed 48px icon buttons (span.btn, content 23px) and the chat chips at 390 stay at 2.06-2.14x on every width: not stretched by the screen.
  STRETCH_RATIO_H: 2.5,
  STRETCH_RATIO_W: 3,
  STRETCH_MIN_SAME: 3,     // same-signature elements (tag + classes) in the screen that are over its ratio
  STRETCH_MIN_EXCESS_PX: 24, // and the surplus is at least this many px (a 20px pill at 2x is not a defect)
  // 45-75 characters is the readable line; 720px is ~75 characters of 16px text (~9.6px per character)
  MEASURE_PX: 720,         // the widest LINE of a text container (>= 40 chars of its own text), not the container box
  // a horizontal band with nothing in it, inside the main panel: 40% of the panel's height is a screen that is mostly hole
  GAP_Y_PCT: 0.4,
  // contrast: WCAG 2.1 AA (1.4.3): 4.5:1 for normal text, 3:1 for large text (>= 24px, or >= 18.66px (14pt) at weight >= 700)
  CONTRAST_NORMAL: 4.5,
  CONTRAST_LARGE: 3,
  LARGE_PX: 24,
  LARGE_BOLD_PX: 18.66,
  // touch: WCAG 2.5.5 target 44x44 on the touch widths; 2.5.8 minimum 24x24 on desktop. 1024 = the first width where the app
  // drops the finger (390 and 820 are phone and tablet in the walk; 1440 and 1920 are desktop). 0.5px = sub-pixel rounding of 44.
  TOUCH_PX: 44,
  TOUCH_DESKTOP_PX: 24,
  TOUCH_DESKTOP_FROM_VW: 1024,
  TOUCH_TOLERANCE_PX: 0.5,
  // overflow: 1px of sub-pixel rounding between scrollWidth and clientWidth is not an overflow
  OVERFLOW_TOLERANCE_PX: 1,
  // size-inconsistency: same tag+classes under one parent, tallest / shortest above 1.5x AND at least 12px apart (a 10px chip at 2x is a rounding of text, not a design)
  SIZE_RATIO: 1.5,
  SIZE_MIN_DIFF_PX: 12,
  // spacing: padding, row/column gap and positive margins against the --sp-* scale read from the page's :root (app/tokens/layout.css).
  // Up to 2px is a hairline nudge, not a step of the scale; 0.5px = sub-pixel rounding.
  SPACING_MIN_PX: 2,
  SPACING_TOLERANCE_PX: 0.5,
  SPACING_RAW: 20,         // the first values off the scale kept in the record
  // classes that only animate (nd4-kit.css .rise): elements sharing nothing but these are not one kind
  MOTION_CLASSES: ['rise'],
  // language (T-093.7): Russian letters on a page whose <html lang> is written in other letters are a word nobody translated (i18n.ts falls back to
  // Russian). Someone's words, the letters of a word game and the names of languages carry a lang of their own; these do not: a phrase of the walk,
  // the name of the Russian word set in a title, the letters tried, told by the label of the gallows.
  LANGUAGE_CYRILLIC: ['ru', 'uk', 'be', 'kk', 'ky', 'tg'],
  LANGUAGE_OWN: ['Ищу компанию на рыбалку, выезд в четыре 🎣', 'Кто снова поёт под окном?', 'Русский'],
  LANGUAGE_NOT: '.tg-gallows',
};

// runs in the page (serialised by Playwright): must stay self-contained
function inPage(t) {
  const vw = innerWidth, vh = innerHeight;
  // finite animations (and transitions) still running at the moment of the measure: measureScreen measures again until there are none
  const animating = document.getAnimations().filter((a) => { const it = a.effect?.getTiming().iterations; return it !== Infinity && a.playState !== 'finished' && a.playState !== 'idle'; }).length;
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'META', 'LINK']);
  const REPL = new Set(['IMG', 'CANVAS', 'VIDEO', 'INPUT', 'SELECT', 'TEXTAREA', 'PROGRESS', 'IFRAME', 'svg']);
  const visible = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const clip = (r, b) => ({ x0: Math.max(b.x0, r.left), y0: Math.max(b.y0, r.top), x1: Math.min(b.x1, r.right), y1: Math.min(b.y1, r.bottom) });
  const ok = (c) => c.x1 - c.x0 > 0.5 && c.y1 - c.y0 > 0.5;
  const VP = { x0: 0, y0: 0, x1: vw, y1: vh };
  const sel = (el) => {
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 3; e = e.parentElement) {
      let p = e.tagName.toLowerCase();
      const id = e.getAttribute('data-testid'), scr = e.getAttribute('data-screen');
      if (e.classList.length) p += '.' + [...e.classList].slice(0, 2).join('.');
      if (scr) p += `[data-screen=${scr}]`; else if (id) p += `[data-testid=${id}]`;
      parts.unshift(p);
    }
    return parts.join(' > ');
  };
  const sig = (el) => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].sort().join('.') : '');
  // text of the element itself (not of children), and the boxes of its lines
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
  const lineRects = (el) => {
    const out = [];
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0 && q.height > 0) out.push(q);
    }
    return out;
  };
  const all = [...document.body.querySelectorAll('*')].filter((el) => !SKIP.has(el.tagName) && !(el instanceof SVGElement && el.tagName !== 'svg') && visible(el));

  // content boxes: lines of text, replaced elements and form controls. A button is not a box of its own: its text and icon count,
  // else a stretched tile would fill the screen by being stretched. The bare places of what is on its way (.rw-bone, [data-bone]) stand for
  // the lines and pictures that come: a screen full of them is not an empty one (T-090.9, fixtures gap-bones).
  // What a game board drew in CSS (its cells, pieces, dots, bones) is its picture; a board that drew nothing is still empty
  // (fixtures gap-board, gap-squares).
  const BOARD = '.tg-squares, .tg-reversi, .tg-dots, .tg-chapayev, .tg-dominoes, .tg-sea, .tg-sea-own';
  const content = [];
  for (const el of all) {
    if (REPL.has(el.tagName) || el.matches('.rw-bone, [data-bone], .tg-cell[data-stand]') || (!el.children.length && el.parentElement?.closest(BOARD))) { const c = clip(el.getBoundingClientRect(), VP); if (ok(c)) content.push(c); }
    for (const q of lineRects(el)) { const c = clip(q, VP); if (ok(c)) content.push(c); }
  }
  const union = (rs) => {
    const xs = [...new Set(rs.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b);
    let area = 0;
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = xs[i], b = xs[i + 1];
      const ys = rs.filter((r) => r.x0 <= a && r.x1 >= b).map((r) => [r.y0, r.y1]).sort((p, q) => p[0] - q[0]);
      let end = -Infinity, len = 0;
      for (const [s, e] of ys) { if (e <= end) continue; len += e - Math.max(s, end); end = e; }
      area += len * (b - a);
    }
    return area;
  };
  const biggestHole = (rs, lo, hi, a0, a1) => { // intervals on one axis ([a0,a1] of rs), the widest uncovered stretch in [lo,hi]
    const iv = rs.map((r) => [Math.max(lo, r[a0]), Math.min(hi, r[a1])]).filter(([s, e]) => e > s).sort((p, q) => p[0] - q[0]);
    let at = lo, best = 0;
    for (const [s, e] of iv) { if (s > at) best = Math.max(best, s - at); at = Math.max(at, e); }
    return Math.max(best, hi - at);
  };

  // the main panel: the biggest visible [data-screen]; none -> the whole viewport
  let panel = { x0: 0, y0: 0, x1: vw, y1: vh }, panelSel = '(viewport)', best = 0;
  for (const el of document.querySelectorAll('[data-screen]')) {
    if (!visible(el)) continue;
    const c = clip(el.getBoundingClientRect(), VP);
    const a = ok(c) ? (c.x1 - c.x0) * (c.y1 - c.y0) : 0;
    if (a > best) { best = a; panel = c; panelSel = sel(el); }
  }
  const inPanel = content.map((r) => ({ x0: Math.max(panel.x0, r.x0), y0: Math.max(panel.y0, r.y0), x1: Math.min(panel.x1, r.x1), y1: Math.min(panel.y1, r.y1) })).filter(ok);
  const pw = panel.x1 - panel.x0, ph = panel.y1 - panel.y0;

  // measure: widest line of a text container with >= 40 chars of its own text
  let line = 0, lineSel = '', cont = 0;
  for (const el of all) {
    if (ownText(el).length < 40) continue;
    const ls = lineRects(el).reduce((m, q) => Math.max(m, q.width), 0);
    const cw = el.getBoundingClientRect().width;
    cont = Math.max(cont, cw);
    if (ls > line) { line = ls; lineSel = sel(el); }
  }

  // stretched: boxes of lists / tiles / buttons against what their content needs
  const CAND = 'button, a[href], li, [role=button], [role=option], [role=tab], [role=menuitem], input[type=button], input[type=submit]';
  const isCand = (el) => el.matches(CAND) || (el.parentElement && getComputedStyle(el.parentElement).display.includes('grid'));
  const cands = all.filter(isCand), allSet = new Set(all), candSet = new Set(cands);
  const stretched = [];
  for (const el of cands) {
    const r = el.getBoundingClientRect();
    if (!ok(clip(r, VP))) continue;
    // content = lines of text, replaced elements inside, and the whole boxes of nested candidates (a li holding a button needs the button)
    const inner = []; let hasText = false;
    for (const d of [el, ...el.querySelectorAll('*')]) {
      if (!allSet.has(d)) continue;
      if (d !== el && candSet.has(d)) { const q = d.getBoundingClientRect(); inner.push({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); continue; }
      if (REPL.has(d.tagName)) { const q = d.getBoundingClientRect(); if (q.width && q.height) inner.push({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); }
      for (const q of lineRects(d)) { inner.push({ x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }); hasText = true; }
    }
    if (!inner.length) continue;
    const bx = Math.min(...inner.map((q) => q.x0)), bX = Math.max(...inner.map((q) => q.x1));
    const by = Math.min(...inner.map((q) => q.y0)), bY = Math.max(...inner.map((q) => q.y1));
    const cs = getComputedStyle(el), n = (k) => parseFloat(cs[k]) || 0;
    const needW = (bX - bx) + n('paddingLeft') + n('paddingRight') + n('borderLeftWidth') + n('borderRightWidth');
    const needH = (bY - by) + n('paddingTop') + n('paddingBottom') + n('borderTopWidth') + n('borderBottomWidth');
    // only an element with a box you can SEE can look stretched: a background, a border or a shadow (a bare wrapper li or a text span is not one)
    const boxed = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none'
      || ['Top', 'Right', 'Bottom', 'Left'].some((k) => n('border' + k + 'Width') > 0 && cs['border' + k + 'Style'] !== 'none');
    // no text inside = an icon button (a touch target, sized by the finger, not by the screen); content under 8px = a placeholder dot
    // (the restore code's empty cells: 6px in a 176-361px box)
    if (!hasText || bX - bx < 8 || bY - by < 8 || !boxed) continue;
    stretched.push({ sig: sig(el), sel: sel(el), w: Math.round(r.width), h: Math.round(r.height), needW: Math.round(needW), needH: Math.round(needH), rw: +(r.width / needW).toFixed(2), rh: +(r.height / needH).toFixed(2) });
  }

  // ---- T-082.2b: contrast, touch, overflow, size-inconsistency (self-contained, runs in the page)
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const parseColor = (str) => { // -> [r,g,b,a] or null
    if (!str) return null;
    const m = str.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); if (p.length >= 3 && p.every((x) => !Number.isNaN(x))) return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    if (str === 'transparent') return [0, 0, 0, 0];
    try { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = str; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; } catch { return null; }
  };
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratioOf = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // backgrounds under an element, bottom -> top, up to the nearest opaque one. A gradient is a set of its stop colours (worst point
  // wins); an image (url) or a gradient with stops we cannot read = null (not measured).
  const backdrops = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const img = cs.backgroundImage;
      let opaque = false;
      if (img !== 'none') {
        if (/url\(/.test(img)) return null;
        const stops = (img.match(/(?:rgba?|color)\([^)]*\)/g) || []).map(parseColor);
        if (!stops.length || stops.some((c) => !c)) return null;
        layers.push({ stops });
        opaque = stops.every((c) => c[3] === 1);
      }
      if (!opaque) { const bg = parseColor(cs.backgroundColor); if (!bg) return null; if (bg[3] > 0) { layers.push({ stops: [bg] }); opaque = bg[3] === 1; } }
      if (opaque) break;
    }
    let cands = [[255, 255, 255, 1]]; // the canvas of the page
    for (const l of layers.reverse()) cands = cands.flatMap((b) => l.stops.map((c) => over(c, b))).slice(0, 32);
    return cands;
  };
  const opacityOf = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity) || 0; return o; };
  const disabled = (el) => !!el.closest('[disabled], [aria-disabled="true"]');
  const contrast = [];
  let contrastUnmeasured = 0;
  for (const el of all) {
    if (!ownText(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || disabled(el)) continue;
    const cs = getComputedStyle(el);
    const fg = parseColor(cs.color), fill = parseColor(cs.webkitTextFillColor);
    if (!fg || (fill && fill[3] === 0) || cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text') { contrastUnmeasured++; continue; }
    const bgs = backdrops(el);
    if (!bgs) { contrastUnmeasured++; continue; }
    const a = fg[3] * opacityOf(el);
    const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = px >= t.LARGE_PX || (bold && px >= t.LARGE_BOLD_PX);
    const need = large ? t.CONTRAST_LARGE : t.CONTRAST_NORMAL;
    const worst = Math.min(...bgs.map((b) => ratioOf(over([fg[0], fg[1], fg[2], a], b), b)));
    if (worst < need) contrast.push({ sig: sig(el), sel: sel(el), ratio: +worst.toFixed(2), need, px: Math.round(px), color: cs.color, text: ownText(el).slice(0, 30) });
  }

  // T-082.7.14: a ::before / ::after laid over the containing block (position:absolute; inset:0) is hit as the element itself
  // (feed tiles: .k-words::after, «the whole tile opens the phrase»), so the target is that block, not the line of words
  const stretchedTarget = (el) => {
    for (const which of ['::before', '::after']) {
      const p = getComputedStyle(el, which);
      if (p.content === 'none' || p.display === 'none' || p.position !== 'absolute' || p.pointerEvents === 'none'
        || [p.top, p.right, p.bottom, p.left].some((v) => v !== '0px')) continue;
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.position !== 'static' || cs.transform !== 'none') return e.getBoundingClientRect();
      }
    }
    return null;
  };
  const touchMin = vw >= t.TOUCH_DESKTOP_FROM_VW ? t.TOUCH_DESKTOP_PX : t.TOUCH_PX;
  const touch = [];
  for (const el of all) {
    if (!el.matches('button, a[href], [role=button], input:not([type=hidden])') || disabled(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline') continue; // an inline link inside a sentence: WCAG 2.5.8 exempts it
    let r = el.getBoundingClientRect();
    for (const l of el.labels || []) { const q = l.getBoundingClientRect(); if (q.width * q.height > r.width * r.height) r = q; } // a checkbox is hit through its label
    if (r.width < 2 || r.height < 2) continue; // .k-sr and the like: not a target
    r = stretchedTarget(el) ?? r;
    if (r.width < touchMin - t.TOUCH_TOLERANCE_PX || r.height < touchMin - t.TOUCH_TOLERANCE_PX) touch.push({ sig: sig(el), sel: sel(el), w: Math.round(r.width), h: Math.round(r.height), need: touchMin });
  }

  // text for a screen reader only (.k-sr, .sr-only and what stands inside them): clipped to nothing, so nothing can be cut off
  const unpainted = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.clipPath === 'inset(50%)' || (cs.position === 'absolute' && cs.clip === 'rect(0px, 0px, 0px, 0px)')) return true;
    }
    return false;
  };
  const overflow = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + t.OVERFLOW_TOLERANCE_PX) overflow.push({ kind: 'document', sig: 'document', sel: 'html', sw: doc.scrollWidth, cw: doc.clientWidth });
  for (const el of all) {
    if (el.children.length || !ownText(el)) continue; // a leaf text element
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || /auto|scroll/.test(cs.overflowX) || unpainted(el)) continue;
    if (el.scrollWidth > el.clientWidth + t.OVERFLOW_TOLERANCE_PX) {
      const clipped = /hidden|clip/.test(cs.overflowX);
      overflow.push({ kind: clipped ? (cs.textOverflow === 'ellipsis' ? 'ellipsis' : 'clipped') : 'spills', sig: sig(el), sel: sel(el), sw: el.scrollWidth, cw: el.clientWidth, text: ownText(el).slice(0, 30) });
    }
  }

  // spacing: each side of padding or margin and each gap of a visible HTML element that holds text or children is one value.
  // margin:auto resolves to whatever px centres the box, so it is told apart by the computed (not resolved) value and left out.
  // Safe areas: env(safe-area-inset-*) is 0 in the walk's browser, so the numbers there are the styles' own; on a device with a notch they are not.
  const scale = [];
  for (const [k, v] of document.documentElement.computedStyleMap()) if (k.startsWith('--sp-')) { const px = String(v).trim().match(/^([\d.]+)px$/); if (px) scale.push(Number(px[1])); }
  const spacing = { total: 0, off: 0, share: 0, values: {}, raw: [] };
  if (!scale.length) { spacing.error = 'no --sp-* on :root'; spacing.share = null; }
  else for (const el of all) {
    if (!(el instanceof HTMLElement) || (!el.children.length && !ownText(el)) || unpainted(el)) continue;
    const cs = getComputedStyle(el), map = el.computedStyleMap();
    if (cs.display === 'contents') continue;
    const props = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left',
      ...['margin-top', 'margin-right', 'margin-bottom', 'margin-left'].filter((p) => String(map.get(p)) !== 'auto'),
      ...(/flex|grid/.test(cs.display) ? ['row-gap', 'column-gap'] : [])];
    for (const prop of props) {
      const m = cs.getPropertyValue(prop).match(/^([\d.]+)px$/); // negative margins, `normal` and % gaps do not match
      const v = m ? Number(m[1]) : 0;
      if (v <= t.SPACING_MIN_PX) continue;
      spacing.total++;
      if (scale.some((x) => Math.abs(x - v) <= t.SPACING_TOLERANCE_PX)) continue;
      const px = Math.round(v * 10) / 10;
      spacing.off++;
      spacing.values[px] = (spacing.values[px] ?? 0) + 1;
      if (spacing.raw.length < t.SPACING_RAW) spacing.raw.push({ sel: sel(el), prop, px });
    }
  }
  if (spacing.total) spacing.share = +(spacing.off / spacing.total).toFixed(3);

  const language = [];
  if (!t.LANGUAGE_CYRILLIC.includes((document.documentElement.lang || 'ru').slice(0, 2))) for (const el of all) {
    if (el.closest('[lang]') !== document.documentElement || el.matches(t.LANGUAGE_NOT)) continue;
    for (const text of [ownText(el), ...['placeholder', 'aria-label', 'title', 'alt'].map((a) => el.getAttribute(a) ?? '')])
      if (/[\u0400-\u04FF]/.test(t.LANGUAGE_OWN.reduce((s, own) => s.replace(own, ''), text))) language.push({ sig: sig(el), sel: sel(el), text: text.slice(0, 60) });
  }

  const sizes = [];
  for (const parent of [document.body, ...all]) {
    const by = new Map();
    for (const c of parent.children) {
      // "the same kind" = same tag AND classes; a bare p / div has no kind (two paragraphs of different length are not a defect)
      // T-082.7.14: .rise is the entrance animation, not a kind: a search field, the chosen place and the chips all carry it
      if (!allSet.has(c) || getComputedStyle(c).display === 'inline' || !([...c.classList].some((k) => !t.MOTION_CLASSES.includes(k)) || c.matches('li, button, a[href], [role]'))) continue;
      const h = c.getBoundingClientRect().height;
      if (h < 2) continue;
      (by.get(sig(c)) ?? by.set(sig(c), []).get(sig(c))).push(h);
    }
    for (const [k, hs] of by) {
      if (hs.length < 2) continue;
      const lo = Math.min(...hs), hi = Math.max(...hs);
      if (hi / lo > t.SIZE_RATIO && hi - lo >= t.SIZE_MIN_DIFF_PX) sizes.push({ sig: k, sel: sel(parent), n: hs.length, lo: Math.round(lo), hi: Math.round(hi), ratio: +(hi / lo).toFixed(2) });
    }
  }
  // an element and its only child often share one box: keep the outer one once
  return {
    vw, vh, animating, panel: panelSel, panelW: Math.round(pw), panelH: Math.round(ph),
    fill: +(union(content) / (vw * vh)).toFixed(3), fillPanel: +(union(inPanel) / (pw * ph || 1)).toFixed(3),
    gapY: Math.round(biggestHole(inPanel, panel.y0, panel.y1, 'y0', 'y1')), gapX: Math.round(biggestHole(inPanel, panel.x0, panel.x1, 'x0', 'x1')),
    lineMax: Math.round(line), lineSel, contMax: Math.round(cont), stretched, contrast, contrastUnmeasured, touch, overflow, language, sizes, spacing,
  };
}

// T-082.7.5: the measure and the frame are taken after every FINITE animation has finished (a `.rise` caught at opacity .3 read
// as a contrast violation). Endless animations are skipped. Polled from outside (no waitForFunction: the app's CSP has no
// 'unsafe-eval'). Not finished in `ms` is an error of the step, never a silent pass.
export async function settleAnimations(page, ms = 15000) {
  let left = -1;
  for (const t = Date.now(); Date.now() - t < ms;) {
    left = await page.evaluate(() => document.getAnimations().filter((a) => {
      const it = a.effect?.getTiming().iterations;
      return it !== Infinity && a.playState !== 'finished' && a.playState !== 'idle';
    }).length);
    if (left === 0) { await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); return; }
    await page.waitForTimeout(100);
  }
  throw new Error(`settleAnimations: ${left} finite animation(s) not finished in ${ms} ms`);
}

export async function measureScreen(page, id, w, h) {
  // T-082.7.6: one look is not enough: an animation that starts after the settle (a list drawn by data that came late, a re-mount at a new
  // width) or a transition caught half way gave different contrast numbers in two runs of one walk. The measure is taken again until no finite
  // animation ran at the moment of the look AND two looks in a row found the same elements and numbers; 8 looks at most, then it is said aloud.
  let raw = null, prev = null, stable = false;
  for (let look = 0; look < 8 && !stable; look++) {
    await settleAnimations(page);
    raw = await page.evaluate(inPage, MEASURE_T);
    const now = JSON.stringify([raw.panel, raw.gapY, raw.gapX, raw.lineMax, raw.stretched, raw.contrast, raw.touch, raw.overflow, raw.language, raw.sizes, raw.spacing]);
    stable = raw.animating === 0 && now === prev;
    prev = now;
    if (!stable) await page.waitForTimeout(250);
  }
  if (!stable) console.log(`measure: UNSTABLE ${id}-${w} (8 looks, last animating=${raw.animating})`);
  const violations = [];
  const bad = { h: new Map(), w: new Map() };
  for (const s of raw.stretched) {
    // T-082.7.14: a box no taller than the finger's target (44px) is sized for the finger, not stretched by the screen
    if (s.h > MEASURE_T.TOUCH_PX && s.rh >= MEASURE_T.STRETCH_RATIO_H &&s.h - s.needH >= MEASURE_T.STRETCH_MIN_EXCESS_PX) (bad.h.get(s.sig) ?? bad.h.set(s.sig, []).get(s.sig)).push(s);
    if (s.rw >= MEASURE_T.STRETCH_RATIO_W && s.w - s.needW >= MEASURE_T.STRETCH_MIN_EXCESS_PX) (bad.w.get(s.sig) ?? bad.w.set(s.sig, []).get(s.sig)).push(s);
  }
  const stretchedGroups = [];
  for (const axis of ['h', 'w']) {
    for (const [sig, list] of bad[axis]) {
      if (list.length < MEASURE_T.STRETCH_MIN_SAME) continue;
      const max = Math.max(...list.map((s) => (axis === 'h' ? s.rh : s.rw)));
      stretchedGroups.push({ axis, sig, count: list.length, maxRatio: max, sel: list[0].sel, example: list[0] });
      violations.push(`stretched-${axis} ${list[0].sel} x${list.length} up to ${max}x`);
    }
  }
  const gapPct = raw.panelH ? +(raw.gapY / raw.panelH).toFixed(3) : 0;
  if (gapPct > MEASURE_T.GAP_Y_PCT) violations.push(`gap-y ${raw.gapY}px = ${Math.round(gapPct * 100)}% of ${raw.panel}`);
  if (raw.lineMax > MEASURE_T.MEASURE_PX) violations.push(`measure ${raw.lineMax}px in ${raw.lineSel}`);
  // T-082.2b: each rule groups by element signature (tag + classes), one violation per group, the element count in it
  const group = (list, key) => { const m = new Map(); for (const x of list) (m.get(key(x)) ?? m.set(key(x), []).get(key(x))).push(x); return [...m.values()]; };
  const rules = { contrast: [], touch: [], overflow: [], 'size-inconsistency': [] };
  for (const g of group(raw.contrast, (x) => `${x.sig}|${x.need}`)) {
    const min = Math.min(...g.map((x) => x.ratio));
    rules.contrast.push({ sig: g[0].sig, count: g.length, min, need: g[0].need, example: g[0] });
    violations.push(`contrast ${g[0].sel} x${g.length} min ${min}:1 (need ${g[0].need}, ${g[0].px}px, "${g[0].text}")`);
  }
  for (const g of group(raw.touch, (x) => x.sig)) {
    const small = g.reduce((m, x) => (x.w * x.h < m.w * m.h ? x : m), g[0]);
    rules.touch.push({ sig: g[0].sig, count: g.length, smallest: `${small.w}x${small.h}`, need: g[0].need, example: small });
    violations.push(`touch ${g[0].sel} x${g.length} smallest ${small.w}x${small.h}px (need ${g[0].need})`);
  }
  for (const g of group(raw.overflow, (x) => `${x.kind}|${x.sig}`)) {
    rules.overflow.push({ kind: g[0].kind, sig: g[0].sig, count: g.length, example: g[0] });
    violations.push(g[0].kind === 'document' ? `overflow document scrollWidth ${g[0].sw}px > clientWidth ${g[0].cw}px` : `overflow ${g[0].sel} ${g[0].kind} x${g.length} (scrollWidth ${g[0].sw}px > ${g[0].cw}px, "${g[0].text}")`);
  }
  for (const g of group(raw.sizes, (x) => x.sig)) {
    const worst = g.reduce((m, x) => (x.ratio > m.ratio ? x : m), g[0]);
    rules['size-inconsistency'].push({ sig: g[0].sig, count: g.length, worst });
    violations.push(`size-inconsistency ${worst.sel} > ${g[0].sig} x${worst.n} heights ${worst.lo}..${worst.hi}px (${worst.ratio}x)${g.length > 1 ? ` in ${g.length} lists` : ''}`);
  }
  for (const x of raw.language) violations.push(`language Russian letters in ${x.sel} "${x.text}"`);
  // A note, not a violation: --sp-* is the old vocabulary (tokens/kit.css:3), the archive's sheets are drawn with 10/14/6px, so every
  // screen is off it and the mark would say nothing about the screen. The baseline keeps the notes too: a value new to a screen is NEW.
  // One per screen x width; the set of values is its identity (scripts/design/check-design-baseline.py), the counts are not.
  const notes = [];
  if (raw.spacing.error) notes.push(`spacing no-scale: ${raw.spacing.error}`);
  else if (raw.spacing.off) notes.push(`spacing off-scale ${Object.keys(raw.spacing.values).map(Number).sort((a, b) => a - b).map((v) => `${v}px`).join(',')} x${raw.spacing.off} of ${raw.spacing.total}`);
  const elements = { language: raw.language.length, contrast: raw.contrast.length, touch: raw.touch.length, overflow: raw.overflow.length, 'size-inconsistency': raw.sizes.length };
  const rec = { id, w, h, panel: raw.panel, panelW: raw.panelW, panelH: raw.panelH, fill: raw.fill, fillPanel: raw.fillPanel,
    gapY: raw.gapY, gapYPct: gapPct, gapX: raw.gapX, measure: { line: raw.lineMax, container: raw.contMax, sel: raw.lineSel },
    stretched: stretchedGroups, spacing: raw.spacing, rules, elements, contrastUnmeasured: raw.contrastUnmeasured, violations, notes, raw: { stretched: raw.stretched } };
  console.log(`measure: ${id}-${w} fill=${rec.fill} gap=Y${rec.gapY}px(${Math.round(gapPct * 100)}%)/X${rec.gapX}px line=${rec.measure.line}px violations=${JSON.stringify(violations)}`);
  // T-082.6: the language list's width from the DOM (screens/LangList.tsx), one line per screen that has one
  const lw = await page.evaluate(() => { const u = document.querySelector('ul.k-langs'); const r = u?.getBoundingClientRect(); const w = u?.closest('.nd-panel, [role=radiogroup]')?.getBoundingClientRect(); return u ? { list: Math.round(r.width), window: Math.round(w?.width ?? 0), right: Math.round(r.right), vw: innerWidth, scrollW: document.documentElement.scrollWidth } : null; });
  if (lw) console.log(`langlist: ${id}-${w} list=${lw.list}px window=${lw.window}px right=${lw.right} vw=${lw.vw} scrollWidth=${lw.scrollW}`);
  return rec;
}

// the report of one walk; thresholds go with it so the file says by what it judged
export function writeReport(path, records) {
  writeJson(path, JSON.stringify({ thresholds: MEASURE_T, screens: records.length, violating: records.filter((r) => r.violations.length).map((r) => `${r.id}-${r.w}`), records }, null, 1));
}

// Red and green of every new rule: fixtures/<rule>-bad.html must show a violation OF THAT RULE, -good.html none of it. Same measure,
// phone width (touch wants 390). Prints `rule <name> bad=<n> good=<m>`; returns the number of rules that fail (bad=0 or good>0).
export const FIXTURE_RULES = ['contrast', 'touch', 'overflow', 'size-inconsistency', 'stretched', 'spacing', 'language'];
// T-082.7.14: the pairs of the false positives taken out of a rule: [fixture, rule]
// T-082.5c: the empty band, the long line and each axis of the stretch alone (stretched-bad is over on both, so one threshold could
// rise unseen); their bad pages stand just over the threshold
const FIXTURE_EXTRA = [['gap-y', 'gap-y'], ['gap-bones', 'gap-y'], ['gap-board', 'gap-y'], ['gap-squares', 'gap-y'], ['measure', 'measure'], ['stretched-h', 'stretched-h'], ['stretched-w', 'stretched-w'], ['touch-after', 'touch'], ['overflow-hidden', 'overflow'], ['size-motion', 'size-inconsistency']];
export async function runFixtures(page, dir) {
  await page.setViewportSize({ width: 390, height: 844 });
  let failed = 0;
  for (const [name, rule] of [...FIXTURE_RULES.map((r) => [r, r]), ...FIXTURE_EXTRA]) {
    const n = {};
    for (const kind of ['bad', 'good']) {
      await page.setContent(readFileSync(`${dir}/${name}-${kind}.html`, 'utf8'), { waitUntil: 'load' });
      const rec = await measureScreen(page, `fixture-${name}-${kind}`, 390, 844);
      n[kind] = [...rec.violations, ...rec.notes].filter((v) => v.startsWith(rule)).length;
      if (kind === 'good' && rec.violations.length) console.log(`fixture ${name}-good other violations: ${JSON.stringify(rec.violations)}`);
    }
    console.log(`rule ${name} bad=${n.bad} good=${n.good}`);
    if (n.bad < 1 || n.good !== 0) { failed++; console.error(`fixtures: FAIL rule ${name}: bad=${n.bad} good=${n.good}`); }
  }
  return failed;
}
