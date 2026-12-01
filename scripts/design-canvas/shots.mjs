// Снимки листов Design-холста внутри контейнера Playwright (запускает shots-docker.sh).
// Использование: node /work/shots.mjs [--one <лист.dc.html>]
// Читает /work/project/canvas.json, пишет только в /out.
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
    console.log(`ok ${name} ${w}x${h} ${chrome.split('/').pop()}`);
  } else {
    failed++;
    const why = r.error ? r.error.message : `код ${r.status}${r.signal ? ' сигнал ' + r.signal : ''}${existsSync(png) ? '' : ', PNG не создан'}`;
    console.log(`FAIL ${name} ${why}`);
  }
}
process.exit(failed ? 1 : 0);
