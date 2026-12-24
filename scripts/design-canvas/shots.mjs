// Снимки листов Design-холста внутри контейнера Playwright (запускает shots-docker.sh).
// Использование: node /work/shots.mjs [--one <лист[,лист,…]> [--press <шаг[,шаг,…]>]]
// --press (только с одним листом): после начального кадра нажимает по порядку видимый [data-press="<шаг>"]
// и после каждого шага пишет /out/<лист>.press-<n>-<шаг>.png.
// --press-last: те же шаги и те же проверки одним запуском, кадр только после последнего шага (длинные пути).
// Читает /work/project/canvas.json, пишет только в /out: <лист>.png и <лист>.geo.json (замер геометрии, см. measure()).
// --frames: вместо кадра листа отдельный кадр каждого экрана (data-screen/data-demo) в его размере: <лист>.f-<id>.png.
// --css '<правила>' (можно несколько раз): только замер времени листа с каждым пробным стилем, без кадра листа;
// так ищется, что именно рисуется медленно.
// --timeout <с>: предел на один запуск браузера (по умолчанию 300). Листы снимаются по два сразу.
import { spawn } from 'node:child_process';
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
// готовим только нужные листы; имена --one здесь ещё не проверены, это делается ниже
const oneAt = process.argv.indexOf('--one');
const only = oneAt < 0 ? null : (process.argv[oneAt + 1] ?? '').split(',').map((s) => s.trim().replace(/(\.dc\.html)?$/, '.dc.html'));
for (const sheet of readdirSync(PROJECT).filter((f) => f.endsWith('.dc.html') && (!only || only.includes(f)))) {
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
let press = null;
let lastOnly = false;
let frames = false;
let limit = 300;
const tryCss = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--one') one = args[++i];
  else if (args[i] === '--press') press = args[++i] ?? '';
  else if (args[i] === '--press-last') { press = args[++i] ?? ''; lastOnly = true; }
  else if (args[i] === '--css') tryCss.push(args[++i] ?? '');
  else if (args[i] === '--frames') frames = true;
  else if (args[i] === '--timeout') {
    limit = Number(args[++i]);
    if (!(limit > 0)) { console.error('FAIL args --timeout: нужно число секунд больше нуля'); process.exit(2); }
  }
  else { console.error(`FAIL args неизвестный аргумент: ${args[i]}`); process.exit(2); }
}
if (args.includes('--one') && !one) { console.error('FAIL args --one без имени листа'); process.exit(2); }
const wanted = one ? one.split(',').map((s) => s.trim()).filter(Boolean)
  .map((s) => (s.endsWith('.dc.html') ? s : `${s}.dc.html`)) : null;
if (wanted && !wanted.length) { console.error('FAIL args --one без имени листа'); process.exit(2); }
const steps = press === null ? [] : press.split(',').map((s) => s.trim());
if (press !== null) {
  if (wanted?.length !== 1) { console.error('FAIL args --press только вместе с одним листом в --one'); process.exit(2); }
  if (!steps.every((s) => /^[A-Za-z0-9_-]+$/.test(s))) {
    console.error(`FAIL args --press: шаги (латиница, цифры, _ и -) через запятую: «${press}»`); process.exit(2);
  }
}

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

// Один запуск браузера. По истечении предела завершается вся группа: у chromium есть дочерние процессы, и при обрыве
// только главного они могут остаться и занимать процессор.
function browse(argv) {
  return new Promise((resolve) => {
    const p = spawn(chrome, [...(chrome.endsWith('headless_shell') ? [] : ['--headless=new']),
      '--no-sandbox', '--disable-gpu', '--hide-scrollbars', ...argv], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
    const out = [];
    let late = false;
    const kill = () => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* уже завершён */ } };
    const timer = setTimeout(() => { late = true; kill(); }, limit * 1000);
    p.stdout.on('data', (d) => out.push(d));
    p.on('error', (error) => { clearTimeout(timer); resolve({ status: null, signal: null, stdout: '', error }); });
    p.on('close', (status, signal) => {
      clearTimeout(timer);
      resolve({ status: late ? null : status, signal, stdout: Buffer.concat(out).toString('utf8'),
        error: late ? new Error(`браузер не уложился в ${limit} с`) : null });
    });
  });
}

let boards = {};
try {
  boards = JSON.parse(readFileSync(`${PROJECT}/canvas.json`, 'utf8')).boards ?? {};
} catch (e) {
  console.error(`FAIL canvas.json не читается: ${e.message}`);
  process.exit(1);
}

let sheets = readdirSync(PROJECT).filter((f) => f.endsWith('.dc.html')).sort();
if (wanted) {
  const missing = wanted.filter((s) => !sheets.includes(s));
  if (missing.length) { for (const s of missing) console.error(`FAIL ${s} листа нет в ${PROJECT}`); process.exit(1); }
  sheets = [...new Set(wanted)];
}

// Замер геометрии (T-038.0). Работает в странице: к копии листа дописывается <script>, который через 2 с (после конца
// анимаций, FINAL их сводит к 1 мс) пишет JSON в <script type="application/json" id="t038-geo"> в конец body;
// `chrome --dump-dom` отдаёт DOM, node вырезает JSON и пишет /out/<лист>.geo.json. PNG снимается с исходной копии,
// без этого скрипта. Playwright-API здесь не используется (весь файл запускает headless_shell через browse()).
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
async function measureSheet(sheet, name, w, h, html = readFileSync(`${PROJECT}/${sheet}`, 'utf8')) {
  const src = `${PROJECT}/${name}.geo-src.htm`;
  writeFileSync(src, html + geoScript(name, h));
  const r = await browse([`--window-size=${w},${h}`, '--virtual-time-budget=8000', '--dump-dom', `file://${src}`]);
  if (r.status !== 0) return { ok: false, why: r.error ? r.error.message : `код ${r.status}` };
  const m = /<script[^>]*id="t038-geo"[^>]*>([\s\S]*?)<\/script>/.exec(r.stdout);
  if (!m) return { ok: false, why: 'в DOM нет #t038-geo' };
  try { JSON.parse(m[1]); } catch (e) { return { ok: false, why: `JSON не разобран: ${e.message}` }; }
  writeFileSync(`${OUT}/${name}.geo.json`, m[1]);
  return { ok: true, why: '' };
}

// Нажатия (T-088.0). Для шага n снимается копия листа со скриптом, который нажимает первые n шагов с паузой и пишет
// итог в <script type="application/json" id="t088-press">; итог читается из --dump-dom, кадр: отдельным запуском.
// Функция превращается в строку и исполняется в странице: только DOM, без замыканий на node.
function pressRun(steps) {
  const errors = [];
  addEventListener('error', (e) => errors.push(e.message));
  const done = (res) => {
    const s = document.createElement('script');
    s.type = 'application/json'; s.id = 't088-press';
    s.textContent = JSON.stringify(res).replace(/</g, '\\u003c');
    document.body.appendChild(s);
  };
  // состояние страницы: что и где видно; не изменилось после нажатия: шаг не сработал
  const state = () => location.hash + [...document.body.querySelectorAll('*')].filter((e) => e.tagName !== 'SCRIPT').map((e) => {
    const c = getComputedStyle(e); const b = e.getBoundingClientRect();
    return [e.tagName, e.getAttribute('class'), e.getAttribute('style'), b.x, b.y, b.width, b.height, c.display, c.visibility,
      c.opacity, c.color, c.backgroundColor, c.transform, e.checked,
      [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')].join();
  }).join(';');
  const hiddenWhy = (e) => {
    const b = e.getBoundingClientRect();
    if (!(b.width > 0 && b.height > 0)) return 'нулевой размер';
    if (getComputedStyle(e).visibility === 'hidden') return 'visibility:hidden';
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (!hit) return 'центр вне кадра';
    return e.contains(hit) ? '' : `перекрыт элементом ${hit.tagName.toLowerCase()}.${hit.getAttribute('class') ?? ''}`;
  };
  // Лист может показать следующую кнопку с задержкой: опрос каждые 100 мс до WAIT, и только потом FAIL.
  const WAIT = 2500;
  // Анимации, запущенные нажатием, в headless с виртуальным временем сами не доходят до конца (застывают на первом
  // кадре), поэтому доводим их явно; бесконечную finish() не берёт, она остаётся как есть.
  const finish = () => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* бесконечная */ } });
  const step = (i) => {
    // после последнего шага даём анимациям доиграть до кадра
    // Законченная анимация иногда остаётся в снимке на первом кадре (пустая карточка «Проверьте бумагу»), хотя
    // вычисленный стиль уже конечный: закрепляем его в style и снимаем анимацию. Псевдоэлементы commitStyles не берёт.
    const settle = () => {
      finish();
      document.getAnimations().filter((a) => a.playState === 'finished')
        .forEach((a) => { try { a.commitStyles(); a.cancel(); } catch { /* псевдоэлемент */ } });
    };
    if (i === steps.length) return setTimeout(() => { settle(); done({ ok: true }); }, 1200);
    const fail = (why) => done({ ok: false, i, why });
    const press = (waited) => {
      finish();
      const found = [...document.querySelectorAll('[data-press]')].filter((e) => e.getAttribute('data-press') === steps[i]);
      const el = found.find((e) => !hiddenWhy(e));
      if (!el) {
        if (waited < WAIT) return setTimeout(() => press(waited + 100), 100);
        return fail(found.length ? `элемент не виден: ${hiddenWhy(found[0])}` : 'элемента нет');
      }
      const before = state();
      const seen = errors.length;
      el.click();
      const check = (spent) => {
        if (errors.length > seen) return fail(`ошибка в странице: ${errors[seen]}`);
        // живой лист: после toc-<id> (оглавление) и <id> (кнопка экрана) должен быть виден ровно экран <id>
        const id = steps[i].replace(/^toc-/, '');
        const want = document.querySelector(`[data-press="toc-${id}"]`) ? id : '';
        const open = [...document.querySelectorAll('[data-screen]')].filter((e) => e.getBoundingClientRect().width > 0)
          .map((e) => e.getAttribute('data-screen')).join();
        const changed = state() !== before;
        if (changed && (!want || open === want)) return step(i + 1);
        if (spent < WAIT) return setTimeout(() => check(spent + 100), 100);
        if (changed) return fail(`открыт экран «${open}», а не «${want}»`);
        return fail('после нажатия на странице ничего не изменилось');
      };
      setTimeout(() => check(600), 600);
    };
    press(0);
  };
  setTimeout(() => step(0), 2000);
}
// Возвращает {ok, step, why}; пишет /out/<лист>.press-<n>-<шаг>.png по каждому пройденному шагу.
async function pressSheet(sheet, name, w, h) {
  for (let n = lastOnly ? steps.length : 1; n <= steps.length; n++) {
    const step = steps[n - 1];
    const src = `${PROJECT}/${name}.press-src-${n}.htm`;
    writeFileSync(src, readFileSync(`${PROJECT}/${sheet}`, 'utf8')
      + `<script>(${pressRun.toString()})(${JSON.stringify(steps.slice(0, n))})</script>`);
    const png = `${OUT}/${name}.press-${n}-${step}.png`;
    const run = (mode) => browse([
      `--window-size=${w},${h}`,
      // худший случай: 2,5 с ожидания элемента и 2,5 с ожидания изменения на каждом шаге, 1,2 с после последнего
      `--virtual-time-budget=${10000 + n * 5500}`, mode, `file://${src}`,
    ]);
    const d = await run('--dump-dom');
    if (d.status !== 0) return { ok: false, step, why: d.error ? d.error.message : `код ${d.status}` };
    const m = /<script[^>]*id="t088-press"[^>]*>([\s\S]*?)<\/script>/.exec(d.stdout);
    if (!m) return { ok: false, step, why: 'в DOM нет отметки #t088-press' };
    const res = JSON.parse(m[1]);
    if (!res.ok) return { ok: false, step: steps[res.i], why: res.why };
    const r = await run(`--screenshot=${png}`);
    if (r.status !== 0 || !existsSync(png) || statSync(png).size === 0) return { ok: false, step, why: 'кадр не снят' };
    // --press-last: шаги 1…n пройдены одним запуском (проверка pressRun остановилась бы на первом несработавшем)
    for (let k = lastOnly ? 1 : n; k <= n; k++) console.log(`ok ${name} press ${k} ${steps[k - 1]}`);
  }
  return { ok: true };
}

// Кадр одного экрана в его размере: остальные экраны листа скрыты, этот сдвинут в угол.
async function frameShots(sheet, name) {
  const html = readFileSync(`${PROJECT}/${sheet}`, 'utf8');
  let bad = 0;
  for (const m of html.matchAll(/(data-screen|data-demo)="([\w-]+)" data-width="(\d+)"/g)) {
    const [, key, id, width] = m;
    const height = { 390: 844, 820: 1180, 1440: 900 }[width];
    const src = `${PROJECT}/${name}.f-${id}.htm`;
    const css = `<style>.cap,[${key}]{display:none!important}[${key}="${id}"]{display:flex!important;left:0!important;top:0!important}</style>`;
    const page = html.replace('</head>', `${css}</head>`);
    writeFileSync(src, page);
    const png = `${OUT}/${name}.f-${id}.png`;
    const t0 = Date.now();
    const once = async () => {
      const r = await browse([`--window-size=${width},${height}`, '--virtual-time-budget=4000', `--screenshot=${png}`, `file://${src}`]);
      if (!(r.status === 0 && existsSync(png) && statSync(png).size > 0)) return r.error ? r.error.message : `код ${r.status}`;
      const g = await measureSheet(sheet, `${name}.f-${id}`, width, height, page);
      return g.ok ? '' : `геометрия: ${g.why}`;
    };
    // headless изредка (2 кадра из 132, 24.12) зависает на случайном экране, который в другой раз снимается за секунду:
    // один повтор, только при таймауте и с записью в журнал; второй таймаут подряд остаётся отказом.
    let why = await once();
    if (/не уложился/.test(why)) {
      console.log(`повтор ${name} экран ${id}: ${why}`);
      why = await once();
    }
    if (why) bad++;
    // текст шире или выше своего элемента: не отказ, а подсказка, куда смотреть
    const over = why ? [] : JSON.parse(readFileSync(`${OUT}/${name}.f-${id}.geo.json`, 'utf8')).overflow;
    console.log(`${why ? 'FAIL' : 'ok'} ${name} экран ${id} ${((Date.now() - t0) / 1000).toFixed(1)} с ${why}`
      + (over.length ? `не помещается: ${over.slice(0, 3).map((o) => `${o.sel} «${o.text}»`).join('; ')}` : ''));
  }
  return bad;
}

let failed = 0;
async function shoot(sheet) {
  const name = sheet.replace(/\.dc\.html$/, '');
  let { w, h } = boards[sheet] ?? {};
  if (!(w > 0 && h > 0)) {
    const m = /"\$preview":\{"width":(\d+),"height":(\d+)/.exec(readFileSync(`${PROJECT}/${sheet}`, 'utf8'));
    [w, h] = m ? [Number(m[1]), Number(m[2])] : [1440, 900];
    console.warn(`warn ${sheet}: нет записи в canvas.json boards, беру ${w}x${h}${m ? ' из $preview' : ''}`);
  }
  const png = `${OUT}/${name}.png`;
  if (tryCss.length) {
    const probe = async (css, i) => {
      const src = `${PROJECT}/${name}.css-${i}.htm`;
      writeFileSync(src, readFileSync(`${PROJECT}/${sheet}`, 'utf8').replace('</style>\n</helmet>', `${css}\n</style>\n</helmet>`));
      const t0 = Date.now();
      const r = await browse([`--window-size=${w},${h}`, '--virtual-time-budget=8000', `--screenshot=/tmp/css-${i}.png`, `file://${src}`]);
      console.log(`${r.status === 0 ? 'ok' : 'FAIL'} ${name} ${((Date.now() - t0) / 1000).toFixed(1)} с со стилем: ${css}`);
      if (r.status !== 0) failed++;
    };
    for (let i = 0; i < tryCss.length; i += 2) await Promise.all(tryCss.slice(i, i + 2).map((css, k) => probe(css, i + k)));
    return;
  }
  if (frames) {
    // Общего кадра и замера листа здесь нет: четыре экрана 1440 сразу headless не рисует (замер 23.12: три — 3,3 с,
    // четыре — не закончил и за 300 с), большой лист так же стоит и на --dump-dom. Каждый экран снят и измерен отдельно.
    const bad = await frameShots(sheet, name);
    failed += bad;
    return;
  }
  const t0 = Date.now();
  // предел по умолчанию 300 с: 90 с не хватило widths-table-2560 (полный прогон 30.11)
  const r = await browse([`--window-size=${w},${h}`, '--virtual-time-budget=8000', `--screenshot=${png}`, `file://${PROJECT}/${sheet}`]);
  let ok = r.status === 0 && existsSync(png) && statSync(png).size > 0;
  if (ok) {
    const g = await measureSheet(sheet, name, w, h);
    if (g.ok) console.log(`ok ${name} ${w}x${h} ${chrome.split('/').pop()} geo ${((Date.now() - t0) / 1000).toFixed(1)} с`);
    else { failed++; console.log(`FAIL ${name} геометрия: ${g.why}`); }
    if (steps.length) {
      const p = await pressSheet(sheet, name, w, h);
      if (!p.ok) { failed++; console.log(`FAIL ${name} press ${p.step}: ${p.why}`); }
    }
  } else {
    failed++;
    const why = r.error ? r.error.message : `код ${r.status}${r.signal ? ' сигнал ' + r.signal : ''}${existsSync(png) ? '' : ', PNG не создан'}`;
    console.log(`FAIL ${name} ${why}`);
  }
}
const queue = [...sheets];
await Promise.all([0, 1].map(async () => { for (let s = queue.shift(); s; s = queue.shift()) await shoot(s); }));
process.exit(failed ? 1 : 0);
