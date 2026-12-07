// Снимки листов Design-холста внутри контейнера Playwright (запускает shots-docker.sh).
// Использование: node /work/shots.mjs [--one <лист.dc.html>]
// Читает /work/project/canvas.json, пишет только в /out: <лист>.png и <лист>.geo.json (замер геометрии, см. measure()).
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, statSync, cpSync, copyFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Листы смонтированы только на чтение, а ./support.js (среда холста) лежит отдельно:
// копируем то и другое в tmpfs, рисуем оттуда.
const SOURCE = '/work/project';
const PROJECT = '/tmp/site';
cpSync(SOURCE, PROJECT, { recursive: true });
copyFileSync('/work/support.js', `${PROJECT}/support.js`);

// Полный прогон 30.11: часть листов снята запасным шрифтом (Google Fonts не успели), часть — до конца
// анимации .rise (td-37-long-390 пустой). Поэтому в копии для съёмки:
// 1) CSS Google Fonts и файлы шрифтов скачиваются один раз в /tmp/site/fonts, <link> ведёт на локальный CSS;
// 2) в <head> вставляется стиль, доводящий анимации и переходы до конечного кадра сразу.
// Исходные листы не меняются.
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const FINAL = '<style id="t028-final">*,*::before,*::after{animation-delay:0s!important;animation-duration:1ms!important;'
  + 'animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important}</style>';
mkdirSync(`${PROJECT}/fonts`, { recursive: true });
const cssLocal = new Map();
async function localCss(href) {
  if (cssLocal.has(href)) return cssLocal.get(href);
  const url = href.replaceAll('&amp;', '&');
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`шрифты: ${res.status} ${url}`);
  let css = await res.text();
  for (const m of [...new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)\s'"]+/g) ?? [])]) {
    const file = `fonts/${createHash('sha256').update(m).digest('hex').slice(0, 16)}.woff2`;
    if (!existsSync(`${PROJECT}/${file}`)) {
      const f = await fetch(m, { headers: { 'User-Agent': UA } });
      if (!f.ok) throw new Error(`шрифт: ${f.status} ${m}`);
      writeFileSync(`${PROJECT}/${file}`, Buffer.from(await f.arrayBuffer()));
    }
    css = css.replaceAll(m, `./${file.slice('fonts/'.length)}`);
  }
  const name = `fonts/${createHash('sha256').update(url).digest('hex').slice(0, 16)}.css`;
  writeFileSync(`${PROJECT}/${name}`, css);
  cssLocal.set(href, `./${name}`);
  return `./${name}`;
}
for (const sheet of readdirSync(PROJECT).filter((f) => f.endsWith('.dc.html'))) {
  let html = readFileSync(`${PROJECT}/${sheet}`, 'utf8');
  for (const href of [...new Set(html.match(/https:\/\/fonts\.googleapis\.com\/css2[^"']+/g) ?? [])]) {
    html = html.replaceAll(href, await localCss(href));
  }
  html = html.includes('</head>') ? html.replace('</head>', `${FINAL}</head>`) : FINAL + html;
  writeFileSync(`${PROJECT}/${sheet}`, html);
}
console.log(`шрифты локально: CSS ${cssLocal.size}, файлов ${readdirSync(`${PROJECT}/fonts`).filter((f) => f.endsWith('.woff2')).length}`);
const OUT = '/out';
const BROWSERS = '/ms-playwright';

const args = process.argv.slice(2);
let one = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--one') one = args[++i];
  else { console.error(`FAIL args неизвестный аргумент: ${args[i]}`); process.exit(2); }
}
if (args.includes('--one') && !one) { console.error('FAIL args --one без имени листа'); process.exit(2); }

// headless_shell: область отрисовки ровно --window-size; у chrome --headless=new она меньше на рамку окна
// (пробный снимок base-themes 30.11: кадр 1180, лист кончался на ~1090, ниже белое).
function findChrome() {
  if (!existsSync(BROWSERS)) return null;
  const shells = readdirSync(BROWSERS).filter((d) => /^chromium_headless_shell-\d+$/.test(d)).sort();
  for (const d of shells.reverse()) {
    const p = `${BROWSERS}/${d}/chrome-linux/headless_shell`;
    if (existsSync(p)) return p;
  }
  const dirs = readdirSync(BROWSERS).filter((d) => /^chromium-\d+$/.test(d)).sort();
  for (const d of dirs.reverse()) {
    const p = `${BROWSERS}/${d}/chrome-linux/chrome`;
    if (existsSync(p)) return p;
  }
  return null;
}

const chrome = findChrome();
if (!chrome) {
  console.error(`FAIL chromium не найден: ожидался ${BROWSERS}/chromium-*/chrome-linux/chrome`);
  process.exit(1);
}

let boards = {};
try {
  boards = JSON.parse(readFileSync(`${PROJECT}/canvas.json`, 'utf8')).boards ?? {};
} catch (e) {
  console.error(`FAIL canvas.json не читается: ${e.message}`);
  process.exit(1);
}

let sheets = readdirSync(PROJECT).filter((f) => f.endsWith('.dc.html')).sort();
if (one) {
  if (!one.endsWith('.dc.html')) one += '.dc.html';
  if (!sheets.includes(one)) { console.error(`FAIL ${one} листа нет в ${PROJECT}`); process.exit(1); }
  sheets = [one];
}

// Замер геометрии (T-038.0). Работает в странице: к копии листа дописывается <script>, который через 2 с (после конца
// анимаций, FINAL их сводит к 1 мс) пишет JSON в <script type="application/json" id="t038-geo"> в конец body;
// `chrome --dump-dom` отдаёт DOM, node вырезает JSON и пишет /out/<лист>.geo.json. PNG снимается с исходной копии,
// без этого скрипта. Playwright-API здесь не используется (весь файл запускает headless_shell через spawnSync).
// Схема JSON (её читает scripts/design-canvas/geo_check.py, описание там же; менять обе стороны вместе):
//   {sheet, h, frames:[{x,y,w,h}], notes:[{text,x,y,w,h}], overflow:[{sel,text,sw,cw,sh,ch}], content:{docH},
//    rows:{"<строка>":{found,visible}}, confirm:null|{text:{x,y,w,h}, button:{x,y,w,h}}}
// Функция ниже превращается в строку (toString) и исполняется в странице: только DOM, без замыканий на node.
function measure(o) {
  const rd = (v) => Math.round(v * 10) / 10;
  const rect = (b) => ({ x: rd(b.left + scrollX), y: rd(b.top + scrollY), w: rd(b.width), h: rd(b.height) });
  const all = [...document.body.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement));
  const cls = (e) => (typeof e.className === 'string' ? e.className : '').split(/\s+/).filter(Boolean);
  const ownText = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  // кадры устройства: как в notes_check.py (.scr — кадр, только если внутри нет .ph/.dev/.phone/.frame)
  const FR = ['ph', 'dev', 'phone', 'frame'];
  const isFr = (e) => ['DIV', 'SECTION', 'MAIN', 'ARTICLE', 'ASIDE'].includes(e.tagName) && cls(e).some((c) => FR.includes(c));
  const frameEls = all.filter((e) => isFr(e) || (['DIV', 'SECTION', 'MAIN', 'ARTICLE', 'ASIDE'].includes(e.tagName)
    && cls(e).includes('scr') && ![...e.querySelectorAll('*')].some(isFr)));
  // пометки: классы из notes_check.py (NOTE_CLASSES) + собственный текст с маркером
  const NC = ['dnote', 'enote', 'lnote', 'note', 'ann', 'verdict', 'dash', 'mark'];
  const isNote = (e) => cls(e).some((c) => NC.includes(c)) || (e.tagName === 'SPAN' && cls(e).includes('badge'))
    || (e.tagName === 'EM' && cls(e).includes('tag')) || (e.tagName === 'ASIDE' && cls(e).includes('side'))
    || ['наш текст', 'как надо', 'Решено', 'убрать'].some((m) => ownText(e).includes(m));
  const inNote = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (isNote(a)) return true; return false; };
  const noteEls = all.filter((e) => isNote(e) && !inNote(e));
  const box = (e) => e.getBoundingClientRect();
  const geo = { sheet: o.sheet, h: o.h, frames: frameEls.map((e) => rect(box(e))), notes: [], overflow: [], content: {}, rows: {}, confirm: null };
  for (const e of noteEls) { const b = box(e); if (b.width > 0 && b.height > 0) geo.notes.push({ text: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), ...rect(b) }); }
  for (const e of all) {
    const st = getComputedStyle(e);
    if (!ownText(e) || (!e.clientWidth && !e.clientHeight) || /auto|scroll/.test(st.overflowX + st.overflowY)) continue;
    if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) {
      geo.overflow.push({ sel: e.tagName.toLowerCase() + (cls(e)[0] ? '.' + cls(e)[0] : ''), text: ownText(e).slice(0, 40),
        sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight });
    }
  }
  geo.overflow = geo.overflow.slice(0, 60);
  geo.content = { docH: document.documentElement.scrollHeight };
  // видимость строки: собственный текст элемента начинается со строки, элемент внутри кадра,
  // его рамка не выходит за кадр и за предков с overflow != visible
  for (const t of o.rows || []) {
    const e = all.find((x) => ownText(x).startsWith(t) && frameEls.some((f) => f.contains(x)));
    if (!e) { geo.rows[t] = { found: false, visible: false }; continue; }
    const b = box(e);
    let vis = b.width > 0 && b.height > 0;
    for (let a = e.parentElement; vis && a && a !== document.documentElement; a = a.parentElement) {
      if (getComputedStyle(a).overflow === 'visible') continue;
      const c = box(a);
      if (b.top < c.top - 0.5 || b.bottom > c.bottom + 0.5 || b.left < c.left - 0.5 || b.right > c.right + 0.5) vis = false;
    }
    geo.rows[t] = { found: true, visible: vis };
  }
  // «Подтвердить ход»: Range по текстовому узлу кнопки и рамка самой кнопки
  if (o.confirm) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const btn = n.textContent.includes(o.confirm) && n.parentElement && n.parentElement.closest('button');
      if (!btn) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      geo.confirm = { text: rect(r.getBoundingClientRect()), button: rect(btn.getBoundingClientRect()) };
      break;
    }
  }
  return geo;
}
const GEO_ROWS = ['Это устройство', 'Не переедет'];   // td-move-138-*; тот же список в geo_check.py (ROW_TEXTS)
function geoScript(name, h) {
  const opts = { sheet: name, h, rows: name.startsWith('td-move-138-') ? GEO_ROWS : [],
    confirm: /^widths-table-(1440|1920|2560)$/.test(name) ? 'Подтвердить ход' : null };
  return `<script>setTimeout(function(){var g=(${measure.toString()})(${JSON.stringify(opts)});`
    + `var s=document.createElement('script');s.type='application/json';s.id='t038-geo';`
    + `s.textContent=JSON.stringify(g).replace(/</g,'\\\\u003c');document.body.appendChild(s)},2000)</script>`;
}
// Возвращает {ok, why}; пишет /out/<лист>.geo.json.
function measureSheet(chromePath, sheet, name, w, h) {
  const src = `${PROJECT}/${name}.geo-src.htm`;
  writeFileSync(src, readFileSync(`${PROJECT}/${sheet}`, 'utf8') + geoScript(name, h));
  const r = spawnSync(chromePath, [
    ...(chromePath.endsWith('headless_shell') ? [] : ['--headless=new']), '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--window-size=${w},${h}`, '--virtual-time-budget=8000', '--dump-dom', `file://${src}`,
  ], { encoding: 'utf8', timeout: 300000, maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) return { ok: false, why: r.error ? r.error.message : `код ${r.status}` };
  const m = /<script[^>]*id="t038-geo"[^>]*>([\s\S]*?)<\/script>/.exec(r.stdout);
  if (!m) return { ok: false, why: 'в DOM нет #t038-geo' };
  try { JSON.parse(m[1]); } catch (e) { return { ok: false, why: `JSON не разобран: ${e.message}` }; }
  writeFileSync(`${OUT}/${name}.geo.json`, m[1]);
  return { ok: true, why: '' };
}

let failed = 0;
for (const sheet of sheets) {
  const name = sheet.replace(/\.dc\.html$/, '');
  let { w, h } = boards[sheet] ?? {};
  if (!(w > 0 && h > 0)) {
    console.warn(`warn ${sheet}: нет записи в canvas.json boards, беру 1440x900`);
    w = 1440; h = 900;
  }
  const png = `${OUT}/${name}.png`;
  const r = spawnSync(chrome, [
    ...(chrome.endsWith('headless_shell') ? [] : ['--headless=new']), '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    `--window-size=${w},${h}`, '--virtual-time-budget=8000',
    `--screenshot=${png}`, `file://${PROJECT}/${sheet}`,
  ], { encoding: 'utf8', timeout: 300000 }); // 90 с не хватило widths-table-2560 (полный прогон 30.11)
  let ok = r.status === 0 && existsSync(png) && statSync(png).size > 0;
  if (ok) {
    const g = measureSheet(chrome, sheet, name, w, h);
    if (g.ok) console.log(`ok ${name} ${w}x${h} ${chrome.split('/').pop()} geo`);
    else { failed++; console.log(`FAIL ${name} геометрия: ${g.why}`); }
  } else {
    failed++;
    const why = r.error ? r.error.message : `код ${r.status}${r.signal ? ' сигнал ' + r.signal : ''}${existsSync(png) ? '' : ', PNG не создан'}`;
    console.log(`FAIL ${name} ${why}`);
  }
}
process.exit(failed ? 1 : 0);
