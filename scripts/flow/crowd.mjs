// A crowd on the local stand (scripts/flow/crowd.sh): ten people in three towns live through the sosed app (app/, the
// stand's dev server, the real local node behind it) — they register, pick their place on the map, say a phrase, like
// each other, talk when a like comes back, make tables and sit at them. Every step of every person leaves a shot, a line
// of the journal (who, step, screen, ok, ms, the node's errors, the console's errors) and the names of the animations
// that ran in the 900 ms after it; with VIDEO=1 every browser leaves a video. SLOW=1 waits ~2 s between steps, so a person can watch
// from their own browser. The end: summary.txt (steps ok of all, slow answers, errors, steps with no motion, who saw
// whom) and the exit code 0 only when every step passed and the towns saw only their own phrases.
import { chromium } from "playwright";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = process.env.APP_URL ?? "http://127.0.0.1:5174";
const OUT = process.env.OUT ?? "/out";
const SLOW = process.env.SLOW === "1";
const N = Number(process.env.PEOPLE ?? 10);
// Video is one ffmpeg per browser, a fifth of a core each: only on request.
const recording = (size) => process.env.VIDEO === "1" ? { recordVideo: { dir: `${OUT}/video`, size } } : {};
const PIN = "483915";
const RUN = Date.now().toString(36).slice(-5);
mkdirSync(`${OUT}/shots`, { recursive: true });
mkdirSync(`${OUT}/video`, { recursive: true });

// All ten in Limassol, a few hundred metres apart (owner 14.10 and 25.10.2026: «в одной точке - Лимассол Кипр», «выбирай
// лимассол, чтобы я тож мог подглянуть как на локальном стенде»): who sees whom is checked by the age bands.
const TOWNS = [
  ["Limas", "Limassol"], ["Limas", "Limassol"], ["Limas", "Limassol"], ["Limas", "Limassol"], ["Limas", "Limassol"], ["Limas", "Limassol"],
  ["Limas", "Limassol"], ["Limas", "Limassol"], ["Limas", "Limassol"], ["Limas", "Limassol"],
];
const NAMES = ["Anna", "Boris", "Chloe", "Dmitri", "Elena", "Fotis", "Giorgos", "Hana", "Irakli", "Nino"];
// Ages (docs/reviews/CROWD_INTERACTION_PLAN_RU.md §2; owner 25.10: «по возрасту были кто-то меньше 21»): five under 21,
// the 20/21 edge from both sides. Who may see whom is the band of docs/chat_RU.md §8.3, applied both ways.
const AGES = [14, 16, 19, 20, 21, 34, 17, 19, 22, 28];
const band = (a) => (a <= 20 ? [Math.max(13, a - 2), a + 2] : [Math.min(21, a - 2), Infinity]);
const inBand = (a, b) => b >= band(a)[0] && b <= band(a)[1];
// Five fixed pairs who may meet (mayMeet): each marks the partner's phrase first, so every person has a mutual mark and a
// chat. Before (run flow-1029-121316) each marked the first three of the feed: Elena's phrase sat 4th-5th for the ones she
// marked, no mark was mutual, and her six converse steps had no chat.
const PAIRS = [["Anna", "Boris"], ["Chloe", "Giorgos"], ["Dmitri", "Hana"], ["Elena", "Fotis"], ["Irakli", "Nino"]];
const partnerOf = (name) => PAIRS.flatMap(([x, y]) => (x === name ? [y] : y === name ? [x] : []))[0];
const mayMeet = (i, j) => TOWNS[i][1] === TOWNS[j][1] && inBand(AGES[i], AGES[j]) && inBand(AGES[j], AGES[i]);
// Each person on their own device (owner 24.10: «разное разрешение разных девайсов»): phones, tablets, laptops, a desktop.
const DEVICES = [
  ["iPhone 14", 390, 844], ["iPhone SE", 375, 667], ["Pixel 7", 412, 915], ["Galaxy S8", 360, 740], ["small phone", 320, 568],
  ["iPad mini", 768, 1024], ["iPad Pro 11", 834, 1194], ["laptop", 1280, 800], ["desktop", 1440, 900], ["full HD", 1920, 1080],
];

const journal = [];
const say = (p, text) => `${RUN} ${NAMES[p.i]}: ${text}`;
function line(rec) {
  journal.push(rec);
  appendFileSync(`${OUT}/journal.jsonl`, JSON.stringify(rec) + "\n");
  console.log(`${rec.ok ? "ok " : "BAD"} ${String(rec.who).padEnd(8)} ${rec.step.padEnd(22)} ${String(rec.ms).padStart(6)} ms  ${rec.screen ?? "-"}  ${rec.note ?? ""}`);
}

// PANEL_URL set (crowd.sh, a browser inside the stand's network): the moderator's panel after the crowd — every page of
// its menu at 1440, signed in the way the stand's e2e does (a session token from SESSION_SECRET, envelopes.spec.ts);
// each page leaves a shot and a journal line (rows seen, the node's errors, the console's errors, an error on screen).
if (process.env.PANEL_URL) {
  const PAGES = ["waitlist", "dsa-notices", "dsa-recipients", "envelopes", "support", "panel-users", "logs/client-errors",
    "logs/audit", "logs/server", "logs/pageviews", "api-keys", "secret-keys", "brands"];
  const b64 = (x) => Buffer.from(x).toString("base64url"), enc = new TextEncoder();
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub: "moderator@webtest.invalid", role: "moderator", brand: null, env: "test", exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(process.env.SESSION_SECRET ?? "web-test-panel-secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const token = `${head}.${body}.${b64(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${head}.${body}`))))}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...recording({ width: 960, height: 600 }) });
  await ctx.addInitScript((t) => localStorage.setItem("panel_jwt", t), token);
  const page = await ctx.newPage();
  let node = [], cons = [];
  page.on("console", (m) => { if (m.type() === "error") cons.push(m.text().slice(0, 200)); });
  page.on("response", (r) => { if (r.status() >= 400) node.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
  let n = 0;
  for (const at of PAGES) {
    node = []; cons = [];
    const t = Date.now();
    let ok = true, note = "";
    try {
      await page.goto(`${process.env.PANEL_URL}/${at}`, { waitUntil: "load", timeout: 30000 });
      await page.waitForTimeout(2500);   // some pages poll the node: networkidle never comes
      const seen = await page.evaluate(() => ({ rows: document.querySelectorAll("tbody tr, [data-testid$='-row']").length, login: location.pathname.startsWith("/login"),
        shut: /No access/.test(document.body.innerText), err: [...document.querySelectorAll(".ant-alert-error, .ant-result-error, [role='alert']")].map((e) => e.textContent?.trim()).filter(Boolean).slice(0, 2) }));
      ok = !seen.login && !seen.err.length && !node.length;
      note = `${seen.shut ? "no access for the moderator" : `${seen.rows} rows`}${seen.login ? ", sent to login" : ""}${seen.err.length ? `, on screen: ${seen.err.join(" | ")}` : ""}`;
    } catch (e) { ok = false; note = String(e).split("\n")[0].slice(0, 300); }
    const shot = `shots/panel-${String(++n).padStart(2, "0")}-${at.replace("/", "-")}.png`;
    await page.screenshot({ path: `${OUT}/${shot}`, fullPage: true }).catch(() => {});
    line({ who: "panel", town: "-", device: "desktop 1440 900", step: at, ok, ms: Date.now() - t, screen: at, note, anim: [], node, console: cons, shot });
  }
  await ctx.close(); await browser.close();
  const bad = journal.filter((r) => !r.ok);
  const sum = [`panel walk: ${journal.length - bad.length} of ${journal.length} pages ok`, ...journal.map((r) => `  ${r.ok ? "ok " : "BAD"} ${r.step}: ${r.note}${r.node.length ? `; node ${r.node.join(", ")}` : ""}${r.console.length ? `; console ${r.console.slice(0, 2).join(" | ")}` : ""} (${r.shot})`)];
  writeFileSync(`${OUT}/panel-summary.txt`, sum.join("\n") + "\n");
  console.log(sum.join("\n"));
  process.exit(bad.length ? 1 : 0);
}

async function step(p, name, fn) {
  const t = Date.now();
  p.nodeErrors = []; p.consoleErrors = []; p.reloads = [];
  await p.page.evaluate(() => { window.__anim = new Set(); }).catch(() => {});
  let ok = true, note = "";
  // the tab locks after pin.lock.idle while others take their turns (screen «locked» in run flow-1025-182252): the PIN
  if (await p.page.locator('[data-screen="locked"]').count().catch(() => 0)) {
    p.locks = (p.locks ?? 0) + 1;
    await p.page.locator('[data-screen="locked"] input').first().fill(PIN).catch(() => {});   // the sixth digit asks (Locked.tsx)
    await p.page.waitForSelector('[data-screen="locked"]', { state: "detached", timeout: 15000 }).catch(() => {});
  }
  // the note keeps the first line for the summary; the journal keeps Playwright's whole call log (run flow-1026-070519:
  // clicks on a visible tab hung 10 s and the first line never said what held them)
  let error;
  try { note = (await fn()) ?? ""; } catch (e) { ok = false; note = String(e).split("\n")[0].slice(0, 300); error = String(e?.message ?? e).slice(0, 4000); }
  await p.page.waitForTimeout(900);
  const ms = Date.now() - t - 900;
  const screen = await p.page.evaluate(() => document.querySelector("[data-screen]")?.getAttribute("data-screen")).catch(() => null);
  const anim = await p.page.evaluate(() => [...(window.__anim ?? [])]).catch(() => []);
  const shot = `shots/${String(p.i).padStart(2, "0")}-${NAMES[p.i]}-${String(++p.n).padStart(2, "0")}-${name}.png`;
  await p.page.screenshot({ path: `${OUT}/${shot}` }).catch(() => {});
  line({ who: NAMES[p.i], town: TOWNS[p.i][1], device: DEVICES[p.i % DEVICES.length].join(" "), step: name, ok, ms, screen, note, anim, node: p.nodeErrors, console: p.consoleErrors, reloads: p.reloads, shot, error });
  if (SLOW) await p.page.waitForTimeout(2000);
  return ok;
}

// Shot pairs (scripts/design/proto-pairs.mjs): the first person (iPhone 14, 390x844, light: theme sea) shoots each
// prototype state it reaches under that screen's id (docs/newdesign/proto/index.json), into OUT/pairs/<id>.png.
// A5 (owner 28.10): the step's (i) open, shot, closed again — the first person only, as pairShot.
async function pairShot(p, id, anyone = false, narrowOnly = false) {
  if (p.i !== 0 && !anyone) return;   // anyone: a state only another person sees (screen 106, the neighbour's puzzle)
  mkdirSync(`${OUT}/pairs`, { recursive: true });
  await p.page.waitForTimeout(500); // past the entry motion
  await p.page.screenshot({ path: `${OUT}/pairs/${id}.png` }).catch(() => {});
  if (process.env.WIDE_PAIRS === "1" && !narrowOnly) await widePair(p.page, id, `${OUT}/pairs`);
}

// WIDE_PAIRS=1 (owner /go 06.11, step 3): the same state also at 390/820/1440, as matchShots, into <dir>/<id>-<width>.png.
// crowd-plan.test.mjs cuts this function out of the source and runs it on a fake page.
const PAIR_WIDTHS = [390, 820, 1440];
async function widePair(pg, id, dir) {
  const was = pg.viewportSize(), made = [];
  for (const width of PAIR_WIDTHS) {
    await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });   // the archive frames: phone 844, tablet 1180, laptop 900 (as back-walk)
    await pg.waitForTimeout(700);
    const path = `${dir}/${id}-${width}.png`;
    await pg.screenshot({ path }).catch(() => {});
    made.push(path);
    // WIDE_PROBE=1: the rail's box and each positioned ancestor at this width, beside the shot (to measure, not to guess)
    if (process.env.WIDE_PROBE === "1") {
      const probe = await pg.evaluate(() => {
        const rail = document.querySelector(".tabbar, nav[class*='rail'], nav");
        const out = [];
        for (let e = rail; e; e = e.parentElement) {
          const c = getComputedStyle(e), r = e.getBoundingClientRect();
          out.push({ tag: e.tagName, cls: String(e.className).slice(0, 80), pos: c.position, top: c.top, bottom: c.bottom, height: c.height, rect: [r.top, r.height].map(Math.round), display: c.display });
        }
        return out;
      }).catch((e) => String(e));
      writeFileSync(`${dir}/${id}-${width}.probe.json`, JSON.stringify(probe, null, 1));
    }
  }
  await pg.setViewportSize(was);
  await pg.waitForTimeout(400);
  return made;
}

async function person(browser, i) {
  const [, w, h] = DEVICES[i % DEVICES.length];
  // Each person from their own address, as different devices are in life: the stand's node believes x-client-ip under its
  // ORIGIN_TOKEN (docker-compose.web.yml, relay/node/src/lib/client_ip.ts), so the sign-up limit counts per person.
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 768, hasTouch: w < 1024, locale: "ru-RU",
    extraHTTPHeaders: { "x-origin-token": process.env.ORIGIN_TOKEN ?? "web-test-origin-token", "x-client-ip": `10.24.${RUN.charCodeAt(0) % 200}.${i + 1}` },
    ...recording({ width: Math.min(w, 960), height: Math.round(h * Math.min(w, 960) / w) }) });
  await ctx.addInitScript(() => {
    try { localStorage.setItem("lang-asked", "1"); } catch {}
    const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    const want = sessionStorage.getItem("crowd-code") ?? Array.from({ length: 16 }, () => alphabet[Math.floor(Math.random() * 32)]).join("");
    sessionStorage.setItem("crowd-code", want);
    const real = crypto.getRandomValues.bind(crypto); let used = false;
    crypto.getRandomValues = (a) => {
      if (!used && a instanceof Uint8Array && a.length === 16) { used = true; for (let k = 0; k < 16; k++) a[k] = alphabet.indexOf(want[k]); return a; }
      return real(a);
    };
    // every animation that runs (CSS, transitions, view transitions), by name, for the journal
    window.__anim = new Set();
    const look = () => { try { for (const a of document.getAnimations()) window.__anim.add(a.animationName ?? a.transitionProperty ?? a.constructor.name); } catch {} requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  const heardNow = [];
  await ctx.exposeFunction("__crowdHeard", (id, text) => { heardNow.push([id, text]); });
  await ctx.addInitScript(() => {
    const seen = new Set();
    const scan = () => {
      for (const el of document.querySelectorAll('[data-testid="theirs"]')) {
        if (!el.checkVisibility()) continue;
        const id = el.closest("[data-id]")?.getAttribute("data-id"), text = el.innerText;
        if (!id || seen.has(id + text)) continue;
        seen.add(id + text);
        window.__crowdHeard(id, text);
      }
    };
    addEventListener("DOMContentLoaded", () => new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["style"] }));
  });
  const page = await ctx.newPage();
  page.__heardNow = heardNow;
  const p = { i, ctx, page, n: 0, nodeErrors: [], consoleErrors: [], reloads: [], phrase: null, liked: 0, limits: [], said: {}, heard: {} };
  page.on("console", async (m) => {
    if (m.type() !== "error") return;
    if (!m.text().includes("same key")) { p.consoleErrors.push(m.text().slice(0, 200)); return; }
    const key = await m.args()[1]?.jsonValue().catch(() => "?");
    const stack = String(await m.args()[2]?.jsonValue().catch(() => "") ?? "").split("\n").slice(0, 6).map((l) => l.trim().split(" (")[0]).join(" < ");
    p.consoleErrors.push(`same key ${key}: ${stack}`);
  });
  page.on("pageerror", (e) => p.consoleErrors.push(String(e).slice(0, 200)));
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (r.status() >= 400 && !/\.(js|ts|tsx|css|svg|woff2)$|^\/@|node_modules|^\/geo\//.test(u.pathname)) p.nodeErrors.push(`${r.request().method()} ${u.pathname} ${r.status()}`);
  });
  return p;
}

// A tab, from wherever the person stands: a screen with no tabs (the match's wait, a chat) is left by Back first.
// A chat screen keeps no history (chat_state.ts starts at lines: []): a line the other side sent while this tab sat on
// the chat is drawn and acked there, and gone once the screen closes. So whatever «theirs» shows is heard before leaving.
async function harvest(p) {
  // the talk stands in a screen, or from the tablet up in the inbox's pane (Chat.tsx Frame: chat-pane)
  const pg = p.page, open = pg.locator('[data-screen="chat"][data-id]:visible, [data-testid="chat-pane"][data-id]:visible');
  for (const [id, x] of pg.__heardNow.splice(0)) if (x.startsWith(RUN)) (p.heard[id] ??= new Set()).add(x);
  if (!(await open.count().catch(() => 0))) return;
  const id = await open.first().getAttribute("data-id").catch(() => null);
  if (!id) return;
  const theirs = (await pg.locator('[data-testid="theirs"]:visible').allInnerTexts().catch(() => [])).filter((x) => x.startsWith(RUN));
  (p.heard[id] ??= new Set()); for (const x of theirs) p.heard[id].add(x);
}

async function tab(p, t, screen) {
  const pg = p.page, sel = `[data-testid="tab-${t}"]:visible`;
  await harvest(p);
  // Five minutes without input lock the app (App.tsx): whoever waited out a round types the PIN (run flow-1102-121801: Dmitri).
  const shut = pg.locator('[data-testid="unlock-pin"]');
  if (await shut.count()) { p.reloads.push("locked while idle: PIN typed"); await shut.fill(PIN); await pg.waitForSelector(sel, { timeout: 30000 }); }
  // The phrase opens full-screen over the feed and has no tab bar on a phone (feed.css .fd-screen, by the sheet w1_card):
  // the bar under it is still «visible» to Playwright, and the like button took 5 of 5 presses (run flow-1026-081126).
  // A person presses Back first.
  // A sheet left open (the notice's «accepted», run flow-1026-125809: 2 of 2 tours stuck under it) is closed the way a
  // person does: a tap on the dim above it (layers.tsx).
  const dim = pg.locator('.dim[data-on="true"]');
  if (await dim.count()) { await dim.first().click({ position: { x: 10, y: 10 }, timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(400); }
  const card = pg.locator('[data-screen="card"] [data-testid="back"]');
  // From 1440 the phrase keeps the rail (wide.css .fd-screen > .tabbar): the tab is pressed as it is (run flow-1026-131941:
  // Nino at 1920 had Back time out)
  if (pg.viewportSize().width < 1440 && (await card.count())) {
    await card.first().click({ timeout: 5000 }); await pg.waitForSelector('[data-screen="card"]', { state: "detached", timeout: 5000 }).catch(() => {});
  }
  // History Back from a deep screen can step past the app (about:blank), so a screen with no tabs reopens the app:
  // the session is kept, the feed with its tabs comes up.
  // A reload asks the PIN, as it should (Unlock.tsx): the person types it.
  if (!(await pg.locator(sel).count())) {
    p.reloads.push(`reload on the way to ${t}`);
    // 09.11.2026: four phones reloading at once waited for "load" (every dev module) past 30 s; as register() does, the
    // document is enough and the screen is waited for, up to three tries.
    let at = null;
    for (let k = 0; !at; k++) {
      await pg.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
      at = await pg.waitForSelector(`${sel}, [data-testid="unlock-pin"]`, { timeout: 30000 }).catch(() => null);
      if (!at && k === 2) throw new Error(`the app did not load in three tries on the way to ${t}`);
    }
    if ((await at.getAttribute("data-testid")) === "unlock-pin") {
      p.reloads.push("PIN typed"); await at.fill(PIN); await pg.waitForSelector(sel, { timeout: 30000 }); }   // the sixth digit asks (Unlock.tsx)
  }
  // The rail ignores a press on the tab already current (TabBar.tsx: tab !== active), so a sub-screen of that tab (the
  // match's wait at 1440) is left by history Back first; noted, it is the app's, not the person's.
  if ((await pg.locator(`${sel}[aria-current="page"]`).count()) && !(await pg.locator(`[data-screen="${screen}"]`).count())) {
    await pg.locator(sel).first().click({ timeout: 10000 }).catch(async (e) => {
      // what lies at the tab's centre, outermost last (run flow-1028-114907: Nino at 1920, a layer-screen took the click)
      const at = await pg.locator(sel).first().evaluate((b) => {
        const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        return document.elementsFromPoint(x, y).slice(0, 6).map((el) => {
          const cs = getComputedStyle(el);
          return `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}${el.dataset.screen ? `[screen=${el.dataset.screen}]` : ""} z=${cs.zIndex} pos=${cs.position} pe=${cs.pointerEvents}`;
        }).join(" > ") + ` @${Math.round(x)},${Math.round(y)} url=${location.pathname}`;
      }).catch(() => "");
      throw new Error(`${e.message.split("\n")[0]} | at the tab: ${at}`);
    });
    if (await pg.waitForSelector(`[data-screen="${screen}"]`, { timeout: 5000 }).then(() => true, () => false)) return;
    p.reloads.push(`the current tab «${t}» did nothing: Back`);
    await pg.goBack().catch(() => {});
    if (await pg.waitForSelector(`[data-screen="${screen}"]`, { timeout: 5000 }).then(() => true, () => false)) return;
  }
  // From 1440 an open phrase lies over the feed with a rail of its own, and the feed's rail under it is «visible» too:
  // the first match is the covered one (run flow-1026-193139: Nino at 1920, «card subtree intercepts pointer events»).
  // A person presses the rail they see, the phrase's.
  // At 1920 the phrase's own rail lay under the layer instead (run flow-1028-122411: «layer-screen intercepts pointer events»),
  // so the tab pressed is the one on top at its own centre, whichever rail holds it.
  const all = pg.locator(sel), n = await all.count();
  let pick = 0;
  for (let k = 0; k < n; k++) {
    if (await all.nth(k).evaluate((b) => { const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!el && b.contains(el); }).catch(() => false)) { pick = k; break; }
  }
  await all.nth(pick).click({ timeout: 10000 }).catch(async (e) => {
    const at = await all.nth(pick).evaluate((b) => {
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const desc = (el) => { const cs = getComputedStyle(el); return `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}${el.dataset.screen ? `[screen=${el.dataset.screen}]` : ""}${el.dataset.role ? `[role=${el.dataset.role}]` : ""} z=${cs.zIndex} pos=${cs.position} op=${cs.opacity} vis=${cs.visibility} pe=${cs.pointerEvents}`; };
      const up = []; for (let el = b; el && up.length < 8; el = el.parentElement) up.push(desc(el));
      return `hit: ${document.elementsFromPoint(x, y).slice(0, 5).map(desc).join(" > ")} || tab's parents: ${up.join(" < ")} || ${document.querySelectorAll(".layer-screen").length} layer-screen @${Math.round(x)},${Math.round(y)} ${location.pathname}`;
    }).catch((x) => `probe failed: ${x}`);
    throw new Error(`${e.message.split("\n")[0]} | ${n} tabs | ${at}`);
  });
  await pg.waitForSelector(`[data-screen="${screen}"]`, { timeout: 20000 });
}

async function register(p) {
  const pg = p.page;
  // On the host network a container starting elsewhere changes the interfaces and Chromium drops the page's modules
  // (net::ERR_NETWORK_CHANGED, a blank screen): load again, up to three times.
  for (let k = 0; ; k++) {
    await pg.goto(BASE + "/").catch(() => {});
    if (await pg.waitForSelector('[data-testid="start"]', { timeout: 15000 }).then(() => true, () => false)) break;
    if (k === 2) throw new Error("the app did not load in three tries");
  }
  await pairShot(p, "splash");
  await pg.click('[data-testid="start"]');
  await pg.waitForSelector('[data-screen="register-1"]'); await pairShot(p, "register-1");
  await pg.fill('[data-testid="name"]', NAMES[p.i]); await pg.check('[data-testid="consent"]');
  // The first person tries 12 first: the floor is 13 (Register.tsx), the form must say so and not go on.
  if (p.i === 0) {
    await pg.fill('[data-testid="age"]', "12");
    const young = await pg.locator('[data-testid="register-age-min"][data-state="young"]').count();
    const goes = await pg.locator('[data-testid="next"]').isEnabled();
    p.limits.push({ limit: "age 13", hit: !!young && !goes, note: `age 12: hint ${young ? "shown" : "not shown"}, «next» ${goes ? "enabled" : "disabled"}` });
  }
  await pg.fill('[data-testid="age"]', String(AGES[p.i]));
  await pg.click('[data-testid="next"]'); await pg.waitForSelector('[data-screen="register-2"]'); await pairShot(p, "register-2");
  // the PIN, then its repeat on a screen of its own (Register.tsx, pin-flow.ts): the sixth digit moves on, the repeat creates
  await pg.fill('[data-testid="pin"]', PIN); await pg.waitForSelector('[data-screen="register-2b"]'); await pairShot(p, "register-2b");
  await pg.fill('[data-testid="pin-again"]', PIN); await pg.waitForSelector('[data-screen="register-3"]', { timeout: 120000 });
  await pairShot(p, "register-3");
  const code = await pg.evaluate(() => sessionStorage.getItem("crowd-code"));
  // docs/newdesign4 05 → 05a: «I wrote it down», then two groups of the four, a new pair each time (data-pair="1,4")
  await pg.click('[data-testid="wrote"]'); await pg.waitForSelector('[data-screen="register-3-check"]'); await pairShot(p, "register-3-check");
  const pair = (await pg.locator('[data-testid="paper-groups"]').getAttribute("data-pair")).split(",").map(Number);
  const gi = pg.locator('[data-testid="paper-groups"] input');
  for (const [i, g] of pair.entries()) await gi.nth(i).fill(code.slice((g - 1) * 4, g * 4));
  await pg.click('[data-testid="confirm"]');
  // a fresh registration: «how it works» first (Intro.tsx), four cards; the even people read them through, the odd skip
  await pg.waitForSelector('[data-screen="intro"]', { timeout: 30000 });
  if (p.i % 2 === 0) for (let k = 0; k < 4; k++) await pg.click('[data-testid="intro-next"]');
  else await pg.click('[data-testid="intro-close"]');
  // no place on a new device: the place screen comes before the feed (App.tsx landing); the person picks it there
  // the place is the intro's fifth card now (wizard-5, Place.tsx in its wizard mode: data-testid="intro-place")
  const at = await pg.waitForSelector('[data-screen="feed"], [data-screen="place"], [data-testid="intro-place"]', { timeout: 30000 });
  p.firstPlace = (await at.getAttribute("data-screen")) !== "feed";
  if (!p.firstPlace) throw new Error("a new identity with no place landed on the feed, not on the place step");
}

async function place(p) {
  const pg = p.page;
  const wizard = (await pg.locator('[data-testid="intro-place"]').count()) > 0;
  if (!wizard && !(await pg.locator('[data-screen="place"]').count())) {
    await tab(p, "me", "me");
    await pg.locator('[data-testid="me-place"]').scrollIntoViewIfNeeded();
    await pg.click('[data-testid="me-place"]'); await pg.waitForSelector('[data-screen="place"]');
  }
  await pg.fill('[data-testid="place-search"]', TOWNS[p.i][0]);
  await pg.waitForSelector('[data-testid="place-city"]', { timeout: 20000 });
  await pg.locator('[data-testid="place-city"]').nth(0).click();
  // the wizard card has no map: the picked city is the point
  if (wizard) {
    await pairShot(p, "wizard-place");   // archive 21 wizard-5, not 22 place (nd4-compare ALIAS)
    await pg.click('[data-testid="place-here"]'); await pg.waitForSelector('[data-screen="feed"]');
    const kept = await pg.evaluate(() => JSON.parse(localStorage.getItem("place.v1") ?? "null"));
    if (!kept) throw new Error("no place kept");
    p.place = kept;
    return `wizard → ${kept.name} ${kept.lat.toFixed(4)},${kept.lon.toFixed(4)}`;
  }
  // newdesign4 28 place-map-noland: the land tiles did not load (Place.tsx tile(): a failed load is null, no land drawn,
  // not known to be sea). The fourth person's map opens with geo/*.json cut; a failed cell stays null for that tab only.
  // Not the third: the app gives every other person the wizard's place card, which has no map (flowW5 15.11: i 0 and 2).
  const noland = p.i === 3;
  if (noland) await pg.route("**/geo/*.json", (r) => r.abort());
  // a small drag of the map: a few hundred metres apart inside the town; the map is its own view behind the big tile
  await pg.click('[data-testid="place-map-open"]');
  await pg.locator('[data-testid="place-map"]').scrollIntoViewIfNeeded();
  const map = await pg.locator('[data-testid="place-map"]').boundingBox();
  const vh = pg.viewportSize().height, top = Math.max(map.y, 0), bottom = Math.min(map.y + map.height, vh);
  const cx = map.x + map.width / 2, cy = (top + bottom) / 2, d = (p.i % 3) * 12 - 12;   // inside the part on screen
  if (bottom - top < 60) throw new Error(`the map is off screen (${Math.round(top)}..${Math.round(bottom)} of ${vh})`);
  await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + d, cy + d, { steps: 6 }); await pg.mouse.up();
  const near = await pg.locator('[data-testid="place-near"]').first().innerText({ timeout: 10000 });
  await pairShot(p, "place");
  if (noland) {
    if (/Возле|Near/.test(near)) { await pg.waitForTimeout(1200); await pairShot(p, "place-map-noland", true); } else p.reloads.push(`place-map-noland: the line says «${near}»`);
    await pg.unroute("**/geo/*.json");
  }
  // newdesign4 24 place-map-3 and 25 place-map-10: the radius is a range (place-map.gen.tsx place-radius, its step named
  // in aria-valuetext); the arrow keys move it a step. First person only; back to the first step before «Here».
  // the map step is the first one past the wizard (flowW 15.11: Anna, the first, always gets the wizard card)
  if (p.i === 1) {
    const rad = pg.locator('[data-testid="place-radius"]').first();
    const says = () => rad.getAttribute("aria-valuetext", { timeout: 5000 }).catch(() => "");
    for (const km of ["3", "10"]) {
      const want = new RegExp(`(^|\\D)${km}\\s*(km|км)`);
      for (let k = 0; k < 4 && !want.test(await says()); k++) { await rad.focus().catch(() => {}); await pg.keyboard.press("ArrowRight"); await pg.waitForTimeout(500); }
      const at = await says();
      if (want.test(at)) { await pg.waitForTimeout(1200); await pairShot(p, `place-map-${km}`, true); } else p.reloads.push(`place-map-${km}: the radius says «${at}»`);
    }
    // newdesign4 26 place-map-sea and 27 place-map-nocity (place-map.ts nearKind): at the 10 km step the map is far out, so
    // a drag south leaves Limassol's coast for the sea, and further on no town is within the circle («…вокруг вас»).
    // At 100 m the drags only reached the next village (flowW3 15.11: «Возле Agios Antonios · 100 м»).
    const box = await pg.locator('[data-testid="place-map"]').boundingBox();
    const said = async () => (await pg.locator('[data-testid="place-near"]').first().innerText().catch(() => "")).trim();
    let moved = 0;   // drags south, undone after the shots
    const dragOnce = async (dir) => {
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y - dir * box.height / 3, { steps: 8 }); await pg.mouse.up();
      await pg.waitForTimeout(900);
    };
    const dragUntil = async (re, id) => {
      for (let k = 0; k < 15 && !re.test(await said()); k++) { await dragOnce(1); moved++; }
      const at = await said();
      if (re.test(at)) { await pg.waitForTimeout(1200); await pairShot(p, id, true); } else p.reloads.push(`${id}: the line says «${at}»`);
    };
    if (box) {
      await dragUntil(/В море|At sea/, "place-map-sea");
      await dragUntil(/вокруг вас|around you/, "place-map-nocity");
    } else p.reloads.push("place-map-sea: no map box");
    // back to the town: the person's place is Limassol, not the sea (flowW3: Anna and Boris lost each other in the feed);
    // the same drags back north (the search field is gone while the map is open: flowW4 15.11, fill timed out)
    for (; moved > 0; moved--) await dragOnce(-1);
    await pg.waitForTimeout(1200);
    if (!/Возле|Near/.test(await said())) throw new Error(`back to ${TOWNS[p.i][0]}: the line says «${await said()}»`);
    await rad.focus().catch(() => {}); await pg.keyboard.press("Home"); await pg.waitForTimeout(500);
  }
  // from the first-entry step «Here» leads to the feed, from Me back to Me
  await pg.click('[data-testid="place-here"]'); await pg.waitForSelector('[data-screen="me"], [data-screen="feed"]');
  const kept = await pg.evaluate(() => JSON.parse(localStorage.getItem("place.v1") ?? "null"));
  if (!kept) throw new Error("no place kept");
  p.place = kept;
  return `${near} → ${kept.name} ${kept.lat.toFixed(4)},${kept.lon.toFixed(4)}`;
}

async function sayPhrase(p) {
  const pg = p.page;
  await tab(p, "feed", "feed");
  // A5 card-need: no phrase of one's own yet, so the card offers «Write a phrase» in place of «I'm in»
  if (p.i === 0 && (await pg.locator('[data-testid="card-open"]').count())) {
    await pg.locator('[data-testid="card-open"]').first().click();
    await pg.waitForSelector('[data-screen="card"]', { timeout: 10000 });
    // the open phrase has its address (owner 07.11.2026)
    if (!/^\/feed\/./.test(new URL(pg.url()).pathname)) throw new Error(`an open phrase is at ${new URL(pg.url()).pathname}, not /feed/<id>`);
    await pg.waitForTimeout(1500);
    p.need = (await pg.locator('[data-screen="card"] [data-testid="need-say"]').count()) > 0;
    await pairShot(p, "card-need");
    await pg.click('[data-screen="card"] [data-testid="back"]').catch(async () => { await pg.goBack(); });
    await pg.waitForSelector('[data-screen="feed"]', { timeout: 10000 });
    await pg.waitForFunction(() => location.pathname === "/feed", null, { timeout: 5000 }).catch(() => {});
    if (new URL(pg.url()).pathname !== "/feed") throw new Error(`the phrase closed, the address is ${new URL(pg.url()).pathname}`);
  }
  await pairShot(p, "feed");
  // the feed's pen on phones and tablets, the rail's «say something» from 1024 on (TabBar.tsx)
  await pg.locator('[data-testid="write"]:visible, [data-testid="rail-say"]:visible, [data-testid="quiet-say"]:visible').first().click(); await pg.waitForSelector('[data-testid="text"]');
  await pairShot(p, "composer");
  p.phrase = say(p, `${["кто на кофе у моря?", "ищу партнёра на шахматы", "собака ищет друга", "кто знает хорошего мастера?", "вечером гуляю у набережной"][p.i % 5]} (${TOWNS[p.i][1]})`);
  await pg.fill('[data-testid="text"]', p.phrase);
  // 09.11.2026: the node asks the model at most MODERATOR_CONCURRENCY (2) at once and answers the rest «could not read; try
  // again later» (relay/node/src/lib/moderator.ts askLimited); ten people sending together hit it. A person presses again:
  // up to three tries, a pause between, and only that answer is retried — a real «no» still fails the step.
  let r;
  for (let k = 0; ; k++) {
    const sent = pg.waitForResponse((x) => x.request().method() === "POST" && new URL(x.url()).pathname === "/feed", { timeout: 20000 });
    await pg.click('[data-testid="send"]');
    r = await sent;
    const busy = r.status() === 422 && /could not read/.test((await r.json().catch(() => ({})))?.error?.message ?? "");
    if (!busy || k === 2) break;
    p.reloads.push(`moderator busy, send again (${k + 1})`);
    await pg.waitForTimeout(1500 + 1000 * k);
  }
  // 422 is the moderator's «no» (relay/node/src/routes/feed.ts refuse): named apart, the converse steps after it fail for it
  if (r.status() === 422) throw new Error(`POST /feed 422: the moderator refused the phrase «${(await r.json().catch(() => ({})))?.error?.message ?? "?"}», no chat can come of it`);
  if (r.status() >= 300) throw new Error(`POST /feed ${r.status()}`);
  await pg.waitForSelector('[data-screen="feed"]', { timeout: 20000 });
  await pairShot(p, "feed-own");
  return p.phrase;
}

async function seen(p) {
  const pg = p.page;
  await tab(p, "tables", "tables"); await tab(p, "feed", "feed");
  await pg.waitForTimeout(1500);
  p.seen = await pg.locator('[data-testid="card"] [data-testid="card-open"]').allInnerTexts();
  return `${p.seen.length} cards: ${p.seen.filter((t) => t.startsWith(RUN)).map((t) => t.split(":")[0].slice(RUN.length + 1)).join(", ")}`;
}

async function feedSearch(p) {
  // newdesign4 43 (search row, its count, «Cancel») and 32/33 (the place line while going down, the head back going up)
  const pg = p.page;
  await pg.click('[data-testid="search-open"]');
  await pg.fill('[data-testid="search"]', RUN);
  const count = await pg.locator('[data-testid="search-count"]').innerText({ timeout: 5000 });
  if (!/\d/.test(count)) throw new Error(`the search count says «${count}»`);
  // 277: under the found phrases, the line that search sees only live ones (the ad slot stays hidden without the flag)
  const note = await pg.locator('[data-testid="search-note"]').innerText({ timeout: 5000 }).catch(() => "");
  if (!note) throw new Error("277: no live-only line under the found phrases");
  const ads = await pg.locator('[data-ad="search results"]').count();
  await pairShot(p, "feed-search");
  await pg.click('[data-testid="search-close"]');
  await pg.waitForSelector('[data-testid="search-open"]', { timeout: 5000 });
  if (await pg.evaluate(() => innerWidth) >= 600) return `search «${count}», «${note}», ad slots ${ads}; not a phone, no scroll line`;
  await pg.mouse.move(195, 500);
  for (let i = 0; i < 6; i++) { await pg.mouse.wheel(0, 200); await pg.waitForTimeout(80); }
  const down = await pg.locator('[data-testid="feed-scroll-head"]').isVisible();
  if (down) await pairShot(p, "nearby-scroll");
  await pg.mouse.wheel(0, -200); await pg.waitForTimeout(200);
  const up = await pg.locator('[data-testid="feed-scroll-head"]').count();
  if (down && up) throw new Error("going up kept the place line instead of the head row");
  await pg.mouse.wheel(0, -5000); await pg.waitForTimeout(200);
  return `search «${count}», «${note}», ad slots ${ads}; place line going down: ${down ? "shown" : "not shown (feed too short to pass the head)"}, going up: gone`;
}

async function like(p) {
  const pg = p.page;
  const cards = pg.locator('[data-testid="card"]');
  const n = await cards.count();
  let done = 0;
  // the partner's card first, then the feed's order
  const texts = await cards.locator('[data-testid="card-open"]').allInnerTexts();
  const mate = texts.findIndex((t) => t.startsWith(`${RUN} ${partnerOf(NAMES[p.i])}:`));
  const order = [...(mate >= 0 ? [mate] : []), ...texts.keys()].filter((k, at, all) => all.indexOf(k) === at);
  if (mate < 0) p.notes = [...(p.notes ?? []), `partner ${partnerOf(NAMES[p.i])}'s phrase not in the feed`];
  for (const k of order) {
    if (done >= 3) break;
    const text = texts[k];
    if (!text.startsWith(RUN) || text === p.phrase) continue;
    await cards.nth(k).locator('[data-testid="card-open"]').click();
    await pg.waitForSelector('[data-screen="card"]', { timeout: 10000 });
    // the open phrase has its address (owner 07.11.2026); counted, so a run says whether it was seen
    if (!/^\/feed\/./.test(new URL(pg.url()).pathname)) throw new Error(`an open phrase is at ${new URL(pg.url()).pathname}, not /feed/<id>`);
    p.notes = [...(p.notes ?? []), `phrase address ${new URL(pg.url()).pathname.slice(0, 16)}…`];
    if (done === 0) await pairShot(p, "card");
    if (done === 0) {
      // newdesign4 55: «?» rings the hand, the marks, «…» in turn; the last Next closes it
      await pg.click('[data-screen="card"] [data-testid="card-help"]');
      const seen = [];
      for (let s = 0; s < 3; s++) {
        await pg.waitForSelector(`[data-testid="tour-card"][data-step="${s}"]`, { timeout: 5000 });
        seen.push(await pg.locator('[data-testid="tour-title"]').innerText());
        // narrow only: resizing under the open tour left its scrim without the card, and «Next» was never reachable
        // (flowW 15.11, Anna like: page.click 30 s) — not reproduced in the app yet
        if (s === 0) await pairShot(p, "help-phrase", false, true);
        await pg.click('[data-testid="tour-next"]');
      }
      if (await pg.locator('[data-testid="tour"]').count()) throw new Error("the tour's last Next left it open");
      p.notes = [...(p.notes ?? []), `tour: ${seen.join(" / ")}`];
    }
    const btn = pg.locator('[data-screen="card"] [data-testid="like"]');
    if (await btn.count()) { await btn.first().click(); done++; await pg.waitForTimeout(400); if (done === 1) await pairShot(p, "card-in"); }
    await pg.click('[data-screen="card"] [data-testid="back"]').catch(async () => { await pg.goBack(); });
    await pg.waitForSelector('[data-screen="feed"]', { timeout: 10000 });
  }
  p.liked = done;
  return `liked ${done}${mate >= 0 ? `, partner ${partnerOf(NAMES[p.i])} first` : `, partner ${partnerOf(NAMES[p.i])} not in the feed`}`;
}

// MATCH_SHOTS=1: screens 110 (offer), 111 (my yes waits), 45 (they said not now) at 390/820/1440, then the run ends: the pair has no chat.
async function matchShots(a, b) {
  const pg = a.page, was = pg.viewportSize(), made = [];
  const shoot = async (name) => {
    for (const width of [390, 820, 1440]) {
      await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });   // the archive frames: phone 844, tablet 1180, laptop 900 (as back-walk)
      await pg.waitForTimeout(700);
      const path = `shots/match-${name}-${width}.png`;
      await pg.screenshot({ path: `${OUT}/${path}` });
      made.push(path);
    }
    await pg.setViewportSize(was);
    await pg.waitForTimeout(400);
  };
  const openOffer = async (q) => {
    await tab(q, "chats", "inbox");
    await q.page.locator('[data-testid="open-match"]').first().click({ timeout: 15000 });
    await q.page.waitForSelector('[data-testid="talk"]', { timeout: 10000 });
  };
  await openOffer(a);
  await shoot("offer-110");
  await pg.click('[data-testid="talk"]');
  await pg.waitForSelector('[data-gone="no"]', { timeout: 15000 });
  await shoot("waiting-111");
  await openOffer(b);
  await b.page.click('[data-testid="not-now"]');
  await pg.waitForSelector('[data-gone="yes"]', { timeout: 20000 });
  await shoot("gone-45");
  return `${made.length} of 9 shots`;
}

async function talk(p) {
  const pg = p.page;
  // 1440+: an offer pressed in the feed's side pane opens in the inbox's pane; it did nothing while the inbox was not mounted
  if (pg.viewportSize().width >= 1440) {
    await tab(p, "feed", "feed");
    const side = pg.locator('[data-testid="talks-pane"] [data-testid="open-match"]');
    await side.first().waitFor({ timeout: 10000 }).catch(() => {});
    if (await side.count()) {
      await side.first().click();
      const shown = await pg.waitForSelector('[data-screen="inbox"] [data-testid="talk"], [data-screen="inbox"] [data-pane="match-waiting"]', { timeout: 10000 }).then(() => true, () => false);
      p.limits.push({ limit: "side pane offer click at 1440", hit: shown, note: shown ? "the offer opened in the inbox's pane" : "pressed, nothing opened" });
      if (!shown) throw new Error("an offer pressed in the side pane opened nothing");
    }
  }
  await tab(p, "chats", "inbox");
  await pg.waitForTimeout(1200);
  let talks = 0;
  // offers in order: one already answered (its wait) is stepped over, not the end of the list (run flow-1028-125842: Anna's yes
  // stood unanswered while the other one met their answered offer first and stopped)
  for (let k = 0, at0 = 0, missed = 0; k < 2; k++) {
    const offer = pg.locator('[data-testid="open-match"]');
    if ((await offer.count()) <= at0) break;
    // the offer can leave the list between the count and the click (run flow-1103-115704, Hana): the list is read again
    if (!(await offer.nth(at0).click({ timeout: 5000 }).then(() => true, () => false))) { k--; if (++missed > 4) break; continue; }
    // An offer already answered opens the waiting screen (no «talk» there; at 1440+ it is the right pane, TalkFrame data-pane): back to the inbox, it waits for the other one.
    const at = await pg.waitForSelector('[data-testid="talk"], [data-screen="match-waiting"], [data-pane="match-waiting"]', { timeout: 10000 });
    if ((await at.getAttribute("data-testid")) !== "talk") { await tab(p, "chats", "inbox"); at0++; k--; if (at0 > 4) break; continue; }
    await pg.click('[data-testid="talk"]');
    await pg.waitForTimeout(1200);
    talks++;
    if (!(await pg.locator('[data-screen="inbox"]').count())) await tab(p, "chats", "inbox");
    await pg.waitForTimeout(800);
  }
  // the chats list comes over the node channel after the screen: wait for a row before counting (run us3tv: Elena's
  // talk-again counted 0 while her shot showed two chats). None at all stays 0 after 10 s, as before.
  await pg.locator('[data-testid="open-chat"]').first().waitFor({ timeout: 10000 }).catch(() => {});
  await pg.screenshot({ path: `${OUT}/shots/inbox-${pg.viewportSize().width}.png` }).catch(() => {});
  await pairShot(p, "inbox");
  const chats = await pg.locator('[data-testid="open-chat"]').count();
  if (chats) {
    await pg.locator('[data-testid="open-chat"]').first().click();
    // a phone opens the chat as its own screen, a tablet and wider in the pane beside the inbox
    // the field opens once the chat's keys came (a wrap for this session, put by the other side): up to 60 s
    const box = pg.locator('[data-testid="text"]:visible:not([disabled])').last();
    if (!(await box.waitFor({ timeout: 60000 }).then(() => true, () => false))) {
      // the app names it and offers new keys (Chat.tsx keys-failed): asked, the step stays red, the talk is not open yet
      // the reason on screen: keys failed here, the other side asked for new ones, or our request waits for theirs
      const why = pg.locator('[data-testid="keys-failed"]:visible, [data-testid="rekey-asked"]:visible, [data-testid="rekey-waiting"]:visible');
      if (await why.count()) { await pg.locator('[data-testid="rekey-ask"]:visible, [data-testid="rekey-agree"]:visible').first().click({ timeout: 5000 }).catch(() => {}); throw new Error(`the chat's keys did not open; the app says so and new keys were asked: «${(await why.first().innerText({ timeout: 5000 }).catch(() => "")).split("\n")[0]}»`); }
      throw new Error("the chat's keys never came: the field stayed off for 60 s, no reason on screen");
    }
    await box.fill(say(p, "привет! рад знакомству"));
    await pg.locator('[data-testid="send"]:visible').last().click();
    await pg.waitForTimeout(800);
    await pairShot(p, "chat");
    if (p.i === 0) await chatMenuShots(p);
  }
  return `said yes to ${talks} offers, chats ${chats}`;
}

// The chat's own sheets at three widths (newdesign4 117 chat-fade, 121 chat-safety, 123 chat-end-confirm): «…» then the
// item, a shot, back. The talk is never ended here: the rounds below still talk in it.
// Back in the open chat (chatMenuShots): a back can land on the inbox or the feed (flowCH5, flowCH9), so through the tab
// force: the inbox can still hold a leaving chat's field for a moment (flowB 15.11: offer at /inbox, field counted)
async function ensureChat(p, force = false) {
  const pg = p.page;
  if (!force && (await pg.locator('[data-testid="text"]:visible').count())) return true;
  await tab(p, "chats", "inbox").catch(() => {});
  const row = pg.locator('[data-testid="open-chat"]:visible').first();
  await row.waitFor({ timeout: 10000 }).catch(() => {});
  const hit = await row.click({ timeout: 8000 }).then(() => true, (e) => String(e).slice(0, 80));
  const ok = await pg.locator('[data-testid="text"]:visible').last().waitFor({ timeout: 45000 }).then(() => true, () => false);
  if (!ok) p.reloads.push(`ensureChat: row click ${hit}, at ${new URL(pg.url()).pathname}, field never came`);
  await pg.waitForTimeout(800);
  return ok;
}

async function chatMenuShots(p) {
  const pg = p.page, was = pg.viewportSize();
  mkdirSync(`${OUT}/pairs`, { recursive: true });
  for (const [item, id, sel] of [["span", "chat-fade", '[data-testid^="span-"]'], ["show-safety", "chat-safety", '[data-screen="chat-safety"]'], ["end", "chat-end-confirm", '[data-screen="chat-end-confirm"]']]) {
    // each width opens the sheet anew: a resize can close it (run flowCH2: chat-safety at 1440 showed the plain chat)
    for (const width of PAIR_WIDTHS) {
      await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await pg.waitForTimeout(700);
      // the pane beside the inbox (820+) draws «…» without its testid (Chat.tsx bar own=false): found by its label «Ещё: <name>» / «More: <name>»
      const more = pg.locator('[data-testid="chat-more"]:visible, button[aria-label^="Ещё: "]:visible, button[aria-label^="More: "]:visible').last();
      // a back can land on the inbox (flowCH5: 390 and 820 after chat-fade): the chat is opened again
      if (!(await more.count())) await ensureChat(p);
      if (!(await more.click({ timeout: 8000 }).then(() => true, () => false))) { p.reloads.push(`menu ${id} ${width}: no «…» at ${new URL(pg.url()).pathname}`); mkdirSync(`${OUT}/miss`, { recursive: true }); await pg.screenshot({ path: `${OUT}/miss/${id}-${width}.png` }).catch(() => {}); continue; }
      if (!(await pg.locator(`[data-testid="${item}"]:visible`).first().click({ timeout: 8000 }).then(() => true, () => false))) { p.reloads.push(`menu ${id} ${width}: no ${item}`); await pg.keyboard.press("Escape"); continue; }
      const on = await pg.locator(`${sel}:visible`).first().waitFor({ state: "visible", timeout: 8000 }).then(() => true, () => false);
      await pg.waitForTimeout(600);
      if (on) await pg.screenshot({ path: `${OUT}/pairs/${id}-${width}.png` }).catch(() => {}); else p.reloads.push(`menu ${id} ${width}: ${sel} not shown`);
      // back to the chat: the sheets ride history (Chat.tsx openMenu pushState); a confirm has its own cancel
      for (let k = 0; k < 3 && (await pg.locator(`${sel}:visible, [data-testid="chat-actions"]:visible`).count()); k++) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(700); }
    }
  }
  // newdesign4 115 chat-offline: the chat reads navigator.onLine (Chat.tsx offline), so the context's offline switch
  // is enough here; the network always comes back
  await ensureChat(p);
  await pg.context().setOffline(true);
  try {
    for (const width of PAIR_WIDTHS) {
      await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await pg.waitForTimeout(900);
      if (!(await pg.locator('[data-testid="text"]:visible').count())) await ensureChat(p);
      await pg.screenshot({ path: `${OUT}/pairs/chat-offline-${width}.png` }).catch(() => {});
    }
  } finally { await pg.context().setOffline(false); }
  await pg.waitForTimeout(1500);
  if (was) await pg.setViewportSize(was);
  // newdesign4 119 chat-game-offer: the dice chip, «offer backgammon», my card waits for the answer (the other side answers in converse)
  const chip = pg.locator('[data-testid="quick-game"]:visible').first();
  if (!(await chip.count())) await ensureChat(p, true);
  // 390: the chats list can stay on screen with the chat closed (no chip): open the row once more
  if (!(await chip.count())) {
    await pg.locator('[data-testid="open-chat"]:visible').first().click({ timeout: 8000 }).catch(() => {});
    await chip.waitFor({ timeout: 15000 }).catch(() => {});
  }
  if (!(await chip.click({ timeout: 8000 }).then(() => true, () => false))) { p.reloads.push(`game offer: no dice chip at ${new URL(pg.url()).pathname} ${pg.viewportSize()?.width}`); mkdirSync(`${OUT}/miss`, { recursive: true }); await pg.screenshot({ path: `${OUT}/miss/game-chip.png` }).catch(() => {}); return; }
  if (!(await pg.locator('[data-testid="game-propose"]:visible').first().click({ timeout: 8000 }).then(() => true, () => false))) { p.reloads.push("game offer: no «offer»"); return; }
  for (const width of PAIR_WIDTHS) {
    await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
    const on = await pg.locator('[data-testid="chat-game"][data-stage="offered"]:visible').first().waitFor({ timeout: 10000 }).then(() => true, () => false);
    await pg.waitForTimeout(700);
    if (on) await pg.screenshot({ path: `${OUT}/pairs/chat-game-offer-${width}.png` }).catch(() => {}); else p.reloads.push(`game offer ${width}: not shown`);
  }
  if (was) await pg.setViewportSize(was);
}

async function rekeyAsk(p) {
  const pg = p.page;
  await ensureChat(p, true);
  await pg.locator('[data-testid="chat-more"]:visible, button[aria-label^="Ещё: "]:visible, button[aria-label^="More: "]:visible').last().click({ timeout: 8000 });
  await pg.locator('[data-testid="rekey-ask"]:visible').first().click({ timeout: 8000 });
  await pg.locator('[data-testid="rekey-waiting"]:visible').first().waitFor({ timeout: 15000 });
  return "asked for new keys, waiting";
}

// the other side: the request card, shot at three widths, then «agree» so the chat goes on with new keys
async function rekeySeen(p) {
  const pg = p.page, was = pg.viewportSize(), card = pg.locator('[data-testid="rekey-asked"]:visible').first();
  mkdirSync(`${OUT}/pairs`, { recursive: true });
  await ensureChat(p, true);
  if (!(await card.waitFor({ timeout: 20000 }).then(() => true, () => false))) throw new Error("no «asks for new keys» card in the chat");
  for (const width of PAIR_WIDTHS) {
    await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
    await pg.waitForTimeout(900);
    if (!(await card.count())) await ensureChat(p, true);
    if (await card.waitFor({ timeout: 8000 }).then(() => true, () => false)) await pg.screenshot({ path: `${OUT}/pairs/chat-keys-${width}.png` }).catch(() => {});
    else p.reloads.push(`chat-keys ${width}: card gone`);
  }
  if (was) await pg.setViewportSize(was);
  // narrowing from 1440 closes the chat pane (flowW2 15.11: Boris was left on the inbox): open it again before «agree»
  await pg.waitForTimeout(700);
  if (!(await pg.locator('[data-testid="rekey-agree"]:visible').count())) await ensureChat(p, true);
  await pg.locator('[data-testid="rekey-agree"]:visible').first().click({ timeout: 8000 });
  return "saw the request, agreed";
}

// One round of talk in every open chat: read what the other side wrote, answer it by quoting its last line. A chat
// counts only from the other side (§1 of the plan): converseCheck below matches what A sent against what B read.
// Round 4 in Limassol sends a 257-character line: chat.message.length is 256 (docs/facts/limits.tsv).
async function converse(p, round) {
  const pg = p.page;
  await tab(p, "chats", "inbox");
  // a chat the other side opened after one's own «yes» comes by the node's channel at once (Inbox.tsx listenInbox);
  // the wait outlives two dropped rooms (talks-logic.ts INBOX_BACKOFF_MS 1 s + 2 s + 5 s)
  await pg.locator('[data-testid="chat"]').first().waitFor({ timeout: 15000 }).catch(() => {});
  const ids = await pg.locator('[data-testid="chat"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-id")));
  if (!ids.length) throw new Error("no chat to talk in");
  let sent = 0;
  for (const id of ids.slice(0, 3)) {
    if (!(await pg.locator('[data-screen="inbox"]').count())) await tab(p, "chats", "inbox");
    await pg.locator(`[data-testid="chat"][data-id="${id}"] [data-testid="open-chat"]`).click({ timeout: 10000 });
    // a game left open over the chat (the board shot, an accepted offer) covers the send button (flowW2 15.11: game-hide
    // intercepts pointer events): back to the talk first
    await pg.waitForTimeout(600);
    const hide = pg.locator('[data-testid="game-hide"]:visible').first();
    if (await hide.count()) await hide.click({ timeout: 5000 }).catch(() => {});
    const box = pg.locator('[data-testid="text"]:visible:not([disabled])').last();
    if (!(await box.waitFor({ timeout: 30000 }).then(() => true, () => false))) { p.reloads.push(`chat ${id.slice(0, 6)}: field off`); continue; }
    // newdesign4 120 chat-game-board: the other side accepts the dice offer (chatMenuShots), the first person shoots the board once
    // the offer opens the game by itself only as a live event (depth/web-platform/chat/chat_state.ts, sys proposal); a chat
    // opened later shows no card, so the dice chip opens the game and the card is waited for. Once per person.
    if (p.i !== 0 && !p.accepted) {
      const accept = pg.locator('[data-testid="game-accept"]:visible').first();
      if (!(await accept.count())) await pg.locator('[data-testid="quick-game"]:visible').first().click({ timeout: 5000 }).catch(() => {});
      if (await accept.click({ timeout: 10000 }).then(() => true, () => false)) p.accepted = true;
      else {
        const stage = await pg.locator('[data-testid="chat-game"]:visible').first().getAttribute("data-stage", { timeout: 2000 }).catch(() => null);
        if (stage === "none") await pg.locator('[data-testid="game-hide"]:visible').first().click({ timeout: 3000 }).catch(() => {});
        else if (stage !== "playing") p.reloads.push(`game accept ${id.slice(0, 6)}: no «accept», stage ${stage}`);
      }
    }
    // the first person's game is closed too when the chat is opened again: the dice chip opens it, a board shows once accepted
    if (p.i === 0 && !p.boardShot && !(await pg.locator('[data-testid="game-board"]:visible').count())) {
      await pg.locator('[data-testid="quick-game"]:visible').first().click({ timeout: 5000 }).catch(() => {});
      const board = await pg.locator('[data-testid="game-board"]:visible').first().waitFor({ timeout: 5000 }).then(() => true, () => false);
      if (!board) {
        const stage = await pg.locator('[data-testid="chat-game"]:visible').first().getAttribute("data-stage", { timeout: 2000 }).catch(() => null);
        p.reloads.push(`game board ${round}: not on, stage ${stage}`);
        await pg.locator('[data-testid="game-hide"]:visible').first().click({ timeout: 3000 }).catch(() => {});
      }
    }
    if (p.i === 0 && !p.boardShot && (await pg.locator('[data-testid="game-board"]:visible').count())) {
      p.boardShot = true;
      const was = pg.viewportSize();
      for (const width of PAIR_WIDTHS) {
        await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        // a resize can close the game (flowD 15.11: 1440 showed the plain chat): the dice chip opens it again
        await pg.waitForTimeout(700);
        if (!(await pg.locator('[data-testid="game-board"]:visible').count())) await pg.locator('[data-testid="quick-game"]:visible').first().click({ timeout: 5000 }).catch(() => {});
        const on = await pg.locator('[data-testid="game-board"]:visible').first().waitFor({ timeout: 8000 }).then(() => true, () => false);
        await pg.waitForTimeout(700);
        if (on) await pg.screenshot({ path: `${OUT}/pairs/chat-game-board-${width}.png` }).catch(() => {}); else p.reloads.push(`game board ${width}: not shown`);
      }
      if (was) await pg.setViewportSize(was);
      await pg.locator('[data-testid="game-hide"]:visible').first().click({ timeout: 5000 }).catch(() => {});
    }
    // an accepted offer or the board shot leaves the game over the talk: the send button under it never takes the click
    // (flowW6 15.11: Anna and Boris converse-1, send click 30 s); back to the talk before a line is typed
    if (await pg.locator('[data-testid="chat-game"]:visible').count()) await pg.locator('[data-testid="game-hide"]:visible').first().click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    const theirs = (await pg.locator('[data-testid="theirs"]:visible').allInnerTexts()).filter((t) => t.startsWith(RUN));
    (p.heard[id] ??= new Set()); for (const t of theirs) p.heard[id].add(t);
    if (round === "read") {
      const pane = pg.locator('[data-testid="chat-pane"]:visible [data-testid="chat-back"]');
      if (await pane.count()) await pane.click(); else await pg.goBack().catch(() => {});
      continue;
    }
    const last = theirs.at(-1);
    let text = say(p, last ? `${round}: отвечаю на «${last.slice(RUN.length + 1, RUN.length + 41)}»` : `${round}: привет, как дела?`);
    if (round === 4 && TOWNS[p.i][1] === "Limassol" && sent === 0) text = say(p, "длинно ").padEnd(257, "я");
    await box.fill(text);
    const typed = await box.inputValue();
    const r = pg.waitForResponse((x) => x.request().method() === "POST" && /\/chats\/[^/]+\/messages$/.test(new URL(x.url()).pathname), { timeout: 15000 }).catch(() => null);
    await pg.locator('[data-testid="send"]:visible').last().click();
    const res = await r;
    if ([...text].length > 256) {
      const kept = [...text].slice(0, 256).join("");
      p.limits.push({ limit: "chat.message.length 256", hit: kept === typed, note: `typed 257, field kept ${[...typed].length}; POST ${res ? res.status() : "none"}` });
      text = kept;
    }
    // Only a line the node took counts as said: the other side cannot be asked to read a line that never left.
    const taken = res ? await res.json().then((b) => b?.accepted === true, () => false) : false;
    if (!taken) { p.reloads.push(`chat ${id.slice(0, 6)}: line not accepted, POST ${res ? res.status() : "none"}`); continue; }
    (p.said[id] ??= []).push(text);
    sent++;
    await pg.waitForTimeout(500);
    // A line that came while this chat was open was drawn and acked: the node will not send it again, and the app keeps no history, so it is read now or never.
    for (const t of (await pg.locator('[data-testid="theirs"]:visible').allInnerTexts()).filter((x) => x.startsWith(RUN))) p.heard[id].add(t);
    await harvest(p);
  }
  return `round ${round}: ${sent} of ${ids.length} chats, heard ${Object.values(p.heard).reduce((a, s) => a + s.size, 0)} lines so far`;
}

// Leaving a talk for the feed and coming back (owner 03.11.2026): the lines already read are still drawn, from the page's
// memory (App.tsx heldLines), since the node does not send acked lines again. Every width the crowd has walks it.
async function talkReturn(p) {
  const pg = p.page;
  const open = async (id) => {
    if (!(await pg.locator('[data-screen="inbox"]').count())) await tab(p, "chats", "inbox");
    await pg.locator(`[data-testid="chat"][data-id="${id}"] [data-testid="open-chat"]`).click({ timeout: 10000 });
    await pg.locator('[data-testid="text"]:visible:not([disabled])').last().waitFor({ timeout: 30000 });
    await pg.waitForTimeout(1200);
    return (await pg.locator('[data-testid="theirs"]:visible').allInnerTexts()).filter((t) => t.startsWith(RUN));
  };
  await tab(p, "chats", "inbox");
  await pg.locator('[data-testid="chat"]').first().waitFor({ timeout: 15000 });
  const ids = await pg.locator('[data-testid="chat"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-id")));
  const id = ids[0];
  if (!id) throw new Error("no talk to return to");
  await open(id);
  // A line said here and now: tab() reopens the page from a chat screen on a phone (above), and a reload rightly empties the
  // memory, so what was read before this page is not asked for. One's own line is held with theirs, and the node never echoes it.
  const mine = say(p, "вернусь и проверю");
  const r = pg.waitForResponse((x) => x.request().method() === "POST" && /\/chats\/[^/]+\/messages$/.test(new URL(x.url()).pathname), { timeout: 15000 }).catch(() => null);
  await pg.locator('[data-testid="text"]:visible:not([disabled])').last().fill(mine);
  await pg.locator('[data-testid="send"]:visible').last().click();
  await r;
  await pg.locator('[data-testid="mine"]:visible', { hasText: mine }).first().waitFor({ timeout: 10000 });
  const lines = async () => (await pg.locator('[data-testid="theirs"]:visible, [data-testid="mine"]:visible').allInnerTexts()).filter((t) => t.includes(RUN));
  const before = await lines();
  const reloadsBefore = p.reloads.length;
  // Out the way a person goes: the talk's own Back, then the feed's tab, then the talks' tab.
  const back = pg.locator('[data-testid="chat-back"]:visible');
  if (await back.count()) await back.first().click(); else await pg.goBack();
  await pg.waitForSelector('[data-testid="tab-feed"]:visible', { timeout: 10000 });   // a person sees the tabs before pressing one
  await tab(p, "feed", "feed");
  await tab(p, "chats", "inbox");
  if (p.reloads.length !== reloadsBefore) throw new Error(`the page was reloaded on the way (${p.reloads.at(-1)}): this step proves nothing`);
  await open(id);
  const after = await lines();
  const lost = before.filter((t) => !after.includes(t));
  if (lost.length) throw new Error(`lost on return: ${lost.length} of ${before.length} lines, first «${lost[0].slice(0, 60)}»`);
  return `${pg.viewportSize().width}: ${before.length} lines kept after the feed and back`;
}

// All 12 games (depth/core/new_table.ts GAMES), at tables: a chat offers backgammon only (chat-game-logic.ts CHIP_GAME).
// One seat at a time per person, so the games go in rounds with no one in two tables; the players may meet (§8.3 band).
const ROUNDS = [
  [["dots", 0, [1]], ["durak", 2, [3, 4]], ["hangman", 8, [9]]],
  [["checkers", 0, [1]], ["poker", 2, [3, 4]], ["backgammon", 9, [8]]],
  [["chess", 1, [0]], ["dominoes", 3, [2, 4]], ["battleship", 8, [9]]],
  [["chapayev", 3, [2]], ["reversi", 5, [4]]],
  [["four", 5, [4]]],
];
const games = [];   // per table: game, maker, players, id, moves by person, lines, what went wrong

// The wizard for one game: the tile, the seats when asked, then «go»; the node's answer gives the table's id.
async function makeGame(p, g) {
  const pg = p.page;
  await tab(p, "tables", "tables");
  // the archive's pairs (newdesign4 screens 82, 83): the empty list and the wizard's first step, once
  if (!p.ntShot && (await pg.locator('[data-testid="quiet"]').count())) await pairShot(p, "tables-empty");
  await pg.click('[data-testid="new-table"]'); await pg.waitForSelector('[data-testid="new-table-games"]');
  if (!p.ntShot) { await pairShot(p, "new-table-1"); p.ntShot = true; }
  await pg.click(`[data-testid="new-table-game-${g.game}"]`);
  if (p.ntShot === true) {
    await pg.click('[data-testid="new-table-next"]'); await pg.waitForSelector('[data-step="2"]');
    // the wizard's step is in the address (owner 07.11.2026): /tables/new/2, and Back is step 1 at /tables/new
    if (new URL(pg.url()).pathname !== "/tables/new/2") throw new Error(`wizard step 2 is at ${new URL(pg.url()).pathname}`);
    await pg.goBack(); await pg.waitForSelector('[data-testid="new-table-games"]', { timeout: 10000 });
    if (new URL(pg.url()).pathname !== "/tables/new") throw new Error(`Back from step 2 is at ${new URL(pg.url()).pathname}`);
    await pg.click('[data-testid="new-table-next"]'); await pg.waitForSelector('[data-step="2"]');
    await pairShot(p, "new-table-2"); p.ntShot = 2;
  }
  for (let k = 0; k < 4 && !(await pg.locator('[data-testid="new-table-go"]').count()); k++) {
    // The stepper a person uses (screen 84: «−», the count, «+»). A click swallowed here left a two-seat table and a third player watching.
    const count = pg.locator('[data-testid="new-table-count"]');
    if (await count.count()) for (let up = 0; up < 5 && (await count.textContent())?.trim() !== String(g.players.length); up++) await pg.click('[data-testid="new-table-seats-more"]:not([aria-disabled="true"])', { timeout: 3000 });
    await pg.click('[data-testid="new-table-next"]'); await pg.waitForTimeout(400);
  }
  if (p.ntShot === 2) { await pairShot(p, "new-table-3"); p.ntShot = 3; }
  const made = pg.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/tables", { timeout: 20000 });
  await pg.click('[data-testid="new-table-go"]');
  const r = await made;
  g.seats = r.request().postDataJSON()?.seats;
  if (g.players.length > 2 && g.seats !== g.players.length) g.notes.push(`table made with ${g.seats} seats for ${g.players.length} players`);
  if (r.status() >= 300) throw new Error(`POST /tables ${r.status()}: ${(await r.text()).slice(0, 120)}`);
  g.id = (await r.json().catch(() => ({}))).id;
  if (!g.id) throw new Error("POST /tables answered with no id");
  await pg.waitForSelector('[data-screen="table"]', { timeout: 15000 }).catch(() => {});
  return `${g.game} for ${g.players.length}: table ${g.id.slice(0, 8)}`;
}

// The list keeps one's own and seated tables behind the «mine» tab (Tables.tsx tables-tab-mine; «all» hides tables-mine):
// a table the person made or sits at is opened from there when the open tab does not show it (run flow-1028-090050:
// 17 ready/stand steps waited 10 s on a hidden tile).
async function openListed(pg, id, p) {
  const tile = pg.locator(`[data-id="${id}"] [data-testid="table-open"]`);
  if (!(await tile.isVisible())) {
    await pg.click('[data-testid="tables-tab-mine"]');
    if (new URL(pg.url()).pathname !== "/tables/mine") throw new Error(`«Mine» is at ${new URL(pg.url()).pathname}, not /tables/mine`);
    // screen 80: the person's tables as the archive's rows, shot once against the archive
    if (p && !p.mineShot) { p.mineShot = true; await tile.waitFor({ timeout: 10000 }).catch(() => {}); await pairShot(p, "tables-mine"); }
  }
  await tile.click({ timeout: 10000 });
  // a table's address carries its id (owner 07.11.2026)
  await pg.waitForFunction((x) => location.pathname === x, `/table/${encodeURIComponent(id)}`, { timeout: 10000 }).catch(() => {});
  if (new URL(pg.url()).pathname !== `/table/${encodeURIComponent(id)}`) throw new Error(`table ${id} is at ${new URL(pg.url()).pathname}`);
}

async function sitAt(p, g) {
  const pg = p.page;
  if (!g.id) throw new Error(`no ${g.game} table to sit at`);
  await tab(p, "tables", "tables");
  const row = pg.locator(`[data-id="${g.id}"] [data-testid="table-open"]`);
  // A guest who stood up stays on the list; the open list looks again every TABLES_LOOK_MS (Tables.tsx, 60 s), so the
  // new table must show up without stepping away (run flow-1026-070519: 7 of 7 «not in the list» before the look).
  if (!(await row.waitFor({ timeout: 70000 }).then(() => true, () => false))) throw new Error(`the ${g.game} table of ${NAMES[g.maker]} is not in the list`);
  const seat = pg.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === `/tables/${g.id}/seat`, { timeout: 15000 }).catch(() => null);
  await row.click();
  await pg.waitForSelector('[data-screen="table"]', { timeout: 15000 });
  const r = await seat;
  const refused = await pg.locator('[data-screen="table"] [data-testid="error"]').first().textContent({ timeout: 2000 }).catch(() => null);
  if (refused) throw new Error(`the table refused: «${refused}»`);
  // run flow-1025-222238: 10 of 14 seats answered 409 already_seated and the step still passed
  if (r && r.status() >= 300) throw new Error(`POST seat ${r.status()}: ${(await r.text().catch(() => "")).slice(0, 120)}`);
  return `at ${g.game}: ${r ? `seat ${r.status()}` : "no POST seat"}`;
}

// Start or accept the game: the maker proposes, the others accept (Table.tsx start-game, accept-game).
async function ready(p, g) {
  const pg = p.page;
  // the wizard leaves the maker on the list (shot 00-Anna-16, run flow-1025-182252): the maker opens the own table
  if (!(await pg.locator('[data-screen="table"]').count())) {
    await tab(p, "tables", "tables");
    await openListed(pg, g.id, p);
    await pg.waitForSelector('[data-screen="table"]', { timeout: 15000 });
    g.notes.push(`${NAMES[p.i]} had to open the table again`);
  }
  for (let k = 0; k < 6; k++) {
    // a guest asks into the round (app/ lost the web's «apply» until 25.10: every guest had «nothing to press»)
    // enabled only: the start screen keeps «Ready» disabled while the other's proposal waits for «accept-game» (crowd 16.11, 10 of 10 *-ready)
    const b = pg.locator('[data-testid="accept-game"]:visible:enabled, [data-testid="start-game"]:visible:enabled, [data-testid="guest-start"]:visible:enabled, [data-testid="apply"]:visible:enabled');
    if (await b.count()) {
      const which = await b.first().getAttribute("data-testid");
      const said = which === "apply" ? pg.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname.startsWith(`/tables/${g.id}/`), { timeout: 10000 }).catch(() => null) : null;
      await b.first().click();
      if (said) { const r = await said; g.notes.push(`${NAMES[p.i]} applied: ${r ? r.status() : "no answer"}`); }
      await pg.waitForTimeout(800); return which;
    }
    if (await pg.locator('[data-screen="table"] .tg-panel button:enabled, [data-testid="word-go"]').count()) return "the board is open";
    await pg.waitForTimeout(1000);
  }
  return `nothing to press at ${g.game}`;
}

// One try at a move: whatever the board offers (columns, edges, squares, keys, cards), a word for the hangman's setter,
// a drag for the physics board. Counted only by the node's 200 on POST /tables/:id/moves.
async function tryMove(p, g) {
  const pg = p.page;
  const moves = (r) => r.request().method() === "POST" && new URL(r.url()).pathname === `/tables/${g.id}/moves`;
  let answer = null;
  // the node's reason rides with a refusal (not_your_turn, stale_seq, illegal_move): «409» alone told nothing (run flow-1026-094507)
  let why = "";
  const watch = (r) => { if (moves(r)) { answer = r.status(); if (answer !== 200) r.json().then((j) => { why = j?.error?.code ?? ""; }, () => {}); } };
  pg.on("response", watch);
  // a narrow device holds a picked move until «Confirm move» (owner 12.11.2026 «Все доски», Table.tsx move-held): press it
  const confirm = () => pg.click('[data-testid="move-confirm"]', { timeout: 1500 }).catch(() => {});
  try {
    // only the hangman's form has word-go; poker's raise form is a .tg-set too (run flow-1026-081126: 30 s waits)
    const word = pg.locator('[data-screen="table"] form.tg-set:has([data-testid="word-go"]) input');
    if (await word.count()) { await word.fill("сосед"); await pg.click('[data-testid="word-go"]'); await pg.waitForTimeout(1200); }
    // battleship-place: the app deals the fleet (owner 27.10.2026, boards-sea.tsx), the crowd only sends it
    const fleet = pg.locator('[data-testid="sea-fleet-go"]:enabled');
    if (await fleet.count()) { await fleet.click(); await pg.waitForTimeout(1200); }
    // chapayev is three taps, not a drag: one's own piece, a reachable cell to aim, then the foot's «flick» tile
    // (boards-physics.tsx: the aimed cell tapped twice); random taps almost never hit the aim twice (runs 6-8: 3, 0 and 1 moves of 2 players)
    const mine = pg.locator('[data-testid="chapayev"] .tg-pc[data-stand="mine"]:enabled');
    for (let k = 0; k < 4 && answer === null && (await mine.count()); k++) {
      await mine.nth(Math.floor(Math.random() * (await mine.count()))).click({ timeout: 3000 }).catch(() => {});
      const reach = pg.locator('[data-testid="chapayev"] .tg-pc[data-reach]:enabled');
      const n = await reach.count();
      if (!n) continue;
      const cell = reach.nth(Math.floor(Math.random() * n));
      await cell.click({ timeout: 3000 }).catch(() => {});
      const go = pg.locator('[data-testid="flick-go"]:enabled');   // owner 19.11 «Вернуть ползунок силы»: the foot's tile flicks
      if (await go.count()) await go.first().click({ timeout: 3000 }).catch(() => {}); else await cell.click({ timeout: 3000 }).catch(() => {});
      await confirm(); await pg.waitForTimeout(900);
    }
    // checkers and chess (SquaresBoard, sq-<id> buttons): the node judges the rules, a random pair is almost always
    // 409 illegal_move (crowd 17.11: checkers 2 of 12, chess 1 of 9). Pick one of my men, then a square at most two
    // steps away (step, jump, pawn, knight), until the node takes one; the app shows no targets, so the crowd tries.
    const sqs = pg.locator('[data-testid="squares"] button[data-testid^="sq-"]:enabled');
    if (await sqs.count()) {
      const ids = await sqs.evaluateAll((els) => els.map((e) => ({ id: e.dataset.testid.slice(3), mine: !!e.querySelector('.tg-man[data-stand="mine"]') })));
      const xy = (id) => [id.charCodeAt(0) - 97, Number(id.slice(1))];
      const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);
      const tries = [];
      for (const m of shuffle(ids.filter((q) => q.mine))) for (const t of shuffle(ids.filter((q) => !q.mine))) {
        const [a1, b1] = xy(m.id), [a2, b2] = xy(t.id);
        if (Math.max(Math.abs(a1 - a2), Math.abs(b1 - b2)) <= 2) tries.push([m.id, t.id]);
      }
      // a capture is compulsory in checkers (crowd 17.11: 4× 409 illegal_move after two steps): diagonal jumps first
      const jump = ([f, t]) => { const [a1, b1] = xy(f), [a2, b2] = xy(t); return Math.abs(a1 - a2) === 2 && Math.abs(b1 - b2) === 2 ? 0 : 1; };
      tries.sort((x, y) => jump(x) - jump(y));
      for (const [from, to] of tries.slice(0, 80)) {
        if (answer === 200) break;
        if (answer !== null) { g.refused.push(`${NAMES[p.i]}: moves ${answer} ${why}`); answer = null; why = ""; }
        await pg.click(`[data-testid="sq-${from}"]`, { timeout: 2000 }).catch(() => {});
        await pg.click(`[data-testid="sq-${to}"]`, { timeout: 2000 }).catch(() => {});
        await confirm(); await pg.waitForTimeout(350);
      }
      // a picked man left over would turn the next tap into its move: drop it with a tap on itself
      if (answer !== 200) { const picked = pg.locator('[data-testid="squares"] button[aria-pressed="true"]'); if (await picked.count()) await picked.first().click().catch(() => {}); }
    }
    // a refused card (durak: it does not beat, 409) is not the end of the try: pick another until one is taken
    for (let k = 0; k < 10 && answer !== 200 && !(await sqs.count()); k++) {
      if (answer !== null) { g.refused.push(`${NAMES[p.i]}: moves ${answer} ${why}`); answer = null; why = ""; }
      // the board's own buttons and those under it (BoardUnder in Table.tsx: poker's bets, durak's take and done) —
      // run flow-1026-102624: poker 0 moves of 3 players, every try 30 s, and durak's defender never took. The turn
      // buttons (roll, ends, the pile, take, bets) live in the table foot's slot .k-tb-acts since 27.10 (foot-slot.tsx).
      const btns = pg.locator('[data-screen="table"] .tg-panel button:enabled, [data-screen="table"] .tg-actions button:enabled, [data-screen="table"] .k-tb-acts button:enabled');
      const n = await btns.count();
      if (!n) {
        const canvas = pg.locator('[data-screen="table"] .tg-panel canvas, [data-screen="table"] .tg-panel svg').first();
        const box = await canvas.boundingBox().catch(() => null);
        if (!box) break;
        await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.8); await pg.mouse.down();
        await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.3, { steps: 8 }); await pg.mouse.up();
        await confirm(); await pg.waitForTimeout(900);
        continue;
      }
      await btns.nth(Math.floor(Math.random() * n)).click({ timeout: 3000 }).catch(() => {});
      await confirm(); await pg.waitForTimeout(600);
    }
  } finally { pg.off("response", watch); }
  g.moves[p.i] = (g.moves[p.i] ?? 0) + (answer === 200 ? 1 : 0);
  if (answer !== null && answer !== 200) g.refused.push(`${NAMES[p.i]}: moves ${answer} ${why}`);
  return answer === null ? "no move sent" : `move: ${answer}`;
}

async function tableTalk(p, g) {
  const pg = p.page;
  const box = pg.locator('[data-testid="line-input"]');
  if (!(await box.count())) return "no field for words (not playing)";
  const text = say(p, `за столом ${g.game}: хорошая партия`).slice(0, 128);
  const r = pg.waitForResponse((x) => x.request().method() === "POST" && new URL(x.url()).pathname === `/tables/${g.id}/lines`, { timeout: 10000 }).catch(() => null);
  await box.fill(text); await box.press("Enter");
  const res = await r;
  if (res?.status() === 200) g.lines++;
  return `line: ${res ? res.status() : "no POST"}`;
}

// Stickers past sticker.minute (6 a minute): the seventh in the same minute must be refused.
async function stickerFlood(p, g) {
  // only the strip on screen: on phones the con foot and a game's turn buttons put it aside (kit.css TAB16, Table.tsx foot),
  // run flow-1028-102239: Chloe at 412 waited 30 s on a hidden chip
  const pg = p.page, st = pg.locator('[data-testid^="sticker-"]:visible');
  if (!(await st.count())) return `no sticker strip on screen at ${pg.viewportSize().width} (the foot holds the game's buttons)`;
  const codes = [];
  const watch = (r) => { if (r.request().method() === "POST" && new URL(r.url()).pathname === `/tables/${g.id}/lines`) codes.push(r.status()); };
  pg.on("response", watch);
  for (let k = 0; k < 8; k++) { await st.nth(k % (await st.count())).click(); await pg.waitForTimeout(250); }
  await pg.waitForTimeout(1500); pg.off("response", watch);
  const err = await pg.locator('[data-screen="table"] [data-testid="error"]').first().innerText({ timeout: 1000 }).catch(() => "");
  p.limits.push({ limit: "sticker.minute 6", hit: codes.some((c) => c >= 400), note: `8 stickers: ${codes.join(" ")}${err ? `; on screen «${err.split("\n")[0]}»` : "; nothing on screen"}` });
  return `stickers ${codes.join(" ")}`;
}

async function standUp(p, g) {
  const pg = p.page;
  // The node seats a person at one table at a time (routes/tables.ts already_seated), so a seat left behind refuses the
  // next round's sit. «…» opens a sheet: wait for «stand up» in it (run flow-1025-222238: counted before the sheet rose,
  // «no stand up» 24 times of 25, everyone kept the seat).
  if (!(await pg.locator('[data-screen="table"]').count())) {
    await tab(p, "tables", "tables");
    await openListed(pg, g.id, p);
    await pg.waitForSelector('[data-screen="table"]', { timeout: 15000 });
  }
  await pg.click('[data-testid="table-more"]');
  const st = pg.locator('[data-testid="table-stand"]');
  await st.waitFor({ timeout: 10000 });
  const r = pg.waitForResponse((x) => x.request().method() === "DELETE" && new URL(x.url()).pathname === `/tables/${g.id}/seat`, { timeout: 10000 }).catch(() => null);
  await st.click();
  const res = await r;
  return `stood up: ${res ? res.status() : "no DELETE"}`;
}

// tables.create.hour (4 an hour): Nino makes tables until the node says no; one more than the limit at most.
async function tableFlood(p) {
  const out = [];
  for (let k = 0; k < 5; k++) {
    const g = { game: "dots", maker: p.i, players: [p.i, p.i], moves: {}, refused: [], lines: 0, notes: [] };
    try { out.push(await makeGame(p, g)); await standUp(p, g); }
    catch (e) { const m = String(e).split("\n")[0]; p.limits.push({ limit: "tables.create.hour 4", hit: /POST \/tables 4\d\d/.test(m), note: `table ${k + 1}: ${m.slice(0, 160)}` }); return out.join("; "); }
  }
  p.limits.push({ limit: "tables.create.hour 4", hit: false, note: "five tables made, no refusal" });
  return out.join("; ");
}

// Playing alone while waiting (chat spec §6.2, owner 25.10: «ну пусть видят. А когда увидит что есть заявка, то уже вместе
// будут играть»): the maker of a dots or sea table opens the puzzle and makes one move in it; the guest reads the list as
// the node gives it (GET /tables, the card's solo); after the guest's application the maker's puzzle folds into the strip.
const SOLO = new Set(["dots", "battleship"]);
async function soloOpen(p, g) {
  const pg = p.page;
  if (!(await pg.locator('[data-screen="table"]').count())) {
    await tab(p, "tables", "tables");
    await openListed(pg, g.id, p);
    await pg.waitForSelector('[data-screen="table"]', { timeout: 15000 });
  }
  await pg.waitForSelector('[data-testid="solo-open"]', { timeout: 15000 });
  const marked = pg.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === `/tables/${g.id}/solo`, { timeout: 15000 });
  await pg.click('[data-testid="solo-open"]');
  const r = await marked;
  if (r.status() !== 204) throw new Error(`POST /tables/:id/solo ${r.status()}`);
  await pg.waitForSelector('[data-testid="solo"]', { timeout: 10000 });
  const first = pg.locator('[data-testid^="solo-edge-"], [data-testid^="solo-cell-"]').first();
  await first.click({ force: true });
  return `puzzle open, mark 204, line «${(await pg.locator('[data-testid="solo-line"]').textContent()) ?? ""}»`;
}
async function soloSeen(p, g) {
  const pg = p.page;
  // a guest already on the list gets no new GET from the tab: the list's own look comes within TABLES_LOOK_MS (60 s)
  // (run flow-1026-110213: Nino at 1920 waited 15 s)
  const listed = pg.waitForResponse((r) => r.request().method() === "GET" && new URL(r.url()).pathname === "/tables", { timeout: 70000 });
  await tab(p, "tables", "tables");
  const body = await (await listed).json().catch(() => ({}));
  const card = (body.items ?? []).find((c) => c.id === g.id);
  if (!card) throw new Error("the table is not in GET /tables");
  if (card.solo !== true) throw new Error(`the card says solo=${card.solo}`);
  // screen 106: the row says «join» beside the neighbour's puzzle; shot once against the archive
  const row = pg.locator(`[data-id="${g.id}"][data-solo]`);
  await row.waitFor({ timeout: 10000 });
  const meta = (await row.textContent()) ?? "";
  if (!p.soloShot) { p.soloShot = true; await pairShot(p, "tables-solo", true); }
  return `card solo=true, row «${meta}»`;
}
async function soloGuest(p) {
  const pg = p.page;
  if (!(await pg.locator('[data-testid="solo-guest"]').waitFor({ timeout: 15000 }).then(() => true, () => false))) throw new Error("no «a neighbour asks» strip after the application");
  return "strip shown over the puzzle";
}

// «Your turn» (design 25.10 B5, protocol §4.6): the player waiting on a move presses «nudge», and the one whose move it
// is hears it on their own table screen. A round already over offers no nudge, and that is said, not failed.
async function nudgeAcross(who, g) {
  let from = null;
  for (const p of who) if (await p.page.locator('[data-testid="nudge"]').isVisible().catch(() => false)) { from = p; break; }
  if (!from) return "no nudge offered (the round is over or not running)";
  const sent = from.page.waitForResponse((x) => x.request().method() === "POST" && new URL(x.url()).pathname.endsWith("/nudge"), { timeout: 10000 });
  await from.page.click('[data-testid="nudge"]');
  const status = (await sent).status();
  if (status !== 204) throw new Error(`the nudge answered ${status}`);
  await from.page.locator('[data-testid="nudge-said"]').waitFor({ timeout: 5000 });
  const heard = [];
  for (const p of who) if (p !== from) {
    if (await p.page.locator('[data-testid="nudged"]').waitFor({ timeout: 5000 }).then(() => true, () => false)) heard.push(NAMES[p.i]);
  }
  if (!heard.length) throw new Error(`${NAMES[from.i]} nudged and nobody at the ${g.game} table heard it`);
  return `${NAMES[from.i]} nudged, heard by ${heard.join(", ")}`;
}

// newdesign4 99 game-reconnect: the table's room drops while the game is live (Table.tsx «reconnecting» only after a live
// room): the network goes off for this one person, the screen is shot at three widths, the network comes back and the
// room must be live again (the screen gone). Once per run, on the first game's maker.
async function reconnectShot(p) {
  const pg = p.page, was = pg.viewportSize(), sign = pg.locator('[data-testid="reconnecting"]:visible').first();
  mkdirSync(`${OUT}/pairs`, { recursive: true });
  // setOffline leaves an open WebSocket alone (flowG 15.11: 20 s, no sign), so the room goes through Playwright's own
  // socket route: the page is reloaded onto it, the live socket is closed with a non-normal code and new ones are refused
  // while «cut» holds (table_room.ts: any code but 1000 and the seat-lost one retries)
  let cut = false; const live = [];
  const tries = { cut: 0, after: [], closed: [] };   // measured, not guessed: what the room tried during and after the cut
  // both ends are closed on the cut: a page side closed alone left the node's socket open, and the room never came back
  // (flowG2 15.11: «reconnecting» 45 s after the cut ended)
  // while cut, a new socket is closed before it opens: the case depth/core/client.ts protocol() once hung on
  // (flowG4 15.11: refused 2, then nothing in 45 s); room_open.test.ts holds the fix
  await pg.routeWebSocket(/./, (ws) => { if (cut) { tries.cut++; return ws.close({ code: 4001, reason: "walk cut" }); } tries.after.push(ws.url().replace(/\?.*/, "")); const server = ws.connectToServer(); server.onClose((code) => tries.closed.push(code)); live.push({ close: async (o) => { await server.close(o).catch(() => {}); await ws.close(o); } }); });
  // a reload asks the PIN (Unlock.tsx; flowG6 15.11: Anna stood on «unlock» and nothing was cut), so it is typed here
  await pg.reload();
  const at = await pg.waitForSelector('[data-nd4-game], [data-testid="unlock-pin"]', { timeout: 30000 }).catch(() => null);
  if (at && (await at.getAttribute("data-testid")) === "unlock-pin") { p.reloads.push("PIN typed before the cut"); await at.fill(PIN); }
  await pg.locator('[data-nd4-game]').first().waitFor({ timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(2500);
  if (!(await pg.locator('[data-nd4-game]').count())) throw new Error("after the reload no table to cut");
  cut = true; tries.after = []; tries.closed = [];
  for (const ws of live.splice(0)) await ws.close({ code: 4001, reason: "walk cut" }).catch(() => {});
  try {
    if (!(await sign.waitFor({ timeout: 20000 }).then(() => true, () => false))) throw new Error("the network went off and no «reconnecting» came");
    for (const width of PAIR_WIDTHS) {
      await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await pg.waitForTimeout(900);
      if (await sign.count()) await pg.screenshot({ path: `${OUT}/pairs/game-reconnect-${width}.png` }).catch(() => {}); else p.reloads.push(`reconnect ${width}: sign gone`);
    }
  } finally {
    cut = false;
    if (was) await pg.setViewportSize(was);
  }
  const back = await pg.locator('[data-testid="reconnecting"]').first().waitFor({ state: "detached", timeout: 45000 }).then(() => true, () => false);
  if (!back) throw new Error(`the network came back and the room stayed «reconnecting» for 45 s (refused while cut ${tries.cut}, opened after ${tries.after.length} ${[...new Set(tries.after)].join(" ")}, node closed ${tries.closed.join(",") || "none"})`);
  return "reconnecting shown and gone";
}

async function playGames(people) {
  const at = (i) => people.find((p) => p.i === i && p.alive);
  for (const round of ROUNDS) {
    const list = round.map(([game, maker, guests]) => ({ game, maker, players: [maker, ...guests], moves: {}, refused: [], lines: 0, notes: [] }))
      .filter((g) => g.players.every((i) => at(i)));
    games.push(...list);
    await Promise.all(list.map(async (g) => {
      const who = g.players.map(at);
      if (!(await step(who[0], `game-${g.game}-make`, () => makeGame(who[0], g)))) return;
      const solo = SOLO.has(g.game) && (await step(who[0], `game-${g.game}-solo`, () => soloOpen(who[0], g)));
      if (solo) await step(who[1], `game-${g.game}-solo-seen`, () => soloSeen(who[1], g));
      for (const p of who.slice(1)) await step(p, `game-${g.game}-sit`, () => sitAt(p, g));
      for (const p of who.slice(1)) await step(p, `game-${g.game}-ready`, () => ready(p, g));
      if (solo) await step(who[0], `game-${g.game}-solo-guest`, () => soloGuest(who[0]));
      await step(who[0], `game-${g.game}-ready`, () => ready(who[0], g));
      for (let k = 0; k < 6; k++) for (const p of who) await step(p, `game-${g.game}-move`, () => tryMove(p, g));
      if (!reconnectShot.done) { reconnectShot.done = true; await step(who[0], `game-${g.game}-reconnect`, () => reconnectShot(who[0])); }
      await step(who[0], `game-${g.game}-nudge`, () => nudgeAcross(who, g));
      for (const p of who) await step(p, `game-${g.game}-talk`, () => tableTalk(p, g));
      if (g.game === "durak") await step(who[0], "game-stickers", () => stickerFlood(who[0], g));
      for (const p of who) await step(p, `game-${g.game}-stand`, () => standUp(p, g));
    }));
  }
}

// The venue's whole path (plan §3.5.2, owner 25.10: «я отправляю код заведению и оно ставит со ссылкой … пользователь
// кликает как переходит»): the cabinet at /adv signs in by the letter (Mailpit), adds a venue at Fotis' point, orders an
// envelope; the moderator reads the code on the panel's «Envelopes to post» and marks it sent; the venue types it,
// publishes an offer with a link and a promo code; Fotis meets it in the feed; the link's exit page and its redirect
// are walked; two reports burn the link. Each letter is one line of venue[] — done or why not.
const MAILPIT = process.env.MAILPIT_URL ?? "http://mailpit:8025";
const PANEL = process.env.PANEL_APP_URL ?? "http://panel:5173";
const venue = [];
const vstep = (key, ok, note) => venue.push({ key, ok, note });

async function panelToken() {
  const b64 = (x) => Buffer.from(x).toString("base64url"), enc = new TextEncoder();
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub: "moderator@webtest.invalid", role: "moderator", brand: null, env: "test", exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(process.env.SESSION_SECRET ?? "web-test-panel-secret"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `${head}.${body}.${b64(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${head}.${body}`))))}`;
}

async function letterToken(to) {
  for (let k = 0; k < 40; k++) {
    const found = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json().catch(() => ({}));
    const id = found.messages?.[0]?.ID;
    if (id) {
      const l = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const m = /\/enter#([0-9a-f]{64})/.exec(`${l.Text ?? ""} ${l.HTML ?? ""}`);
      if (m) return m[1];
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no sign-in letter reached ${to}`);
}

async function venuePath(browser, people) {
  const fotis = people.find((p) => p.i === 5 && p.alive);
  const email = `venue-${RUN}@example.test`, venueName = `Кофейня ${RUN}`, text = `${RUN} третий кофе даром`;
  const cab = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "ru-RU", ...recording({ width: 960, height: 600 }) });
  // The cabinet's cookies are `__Host-…; Secure`, and the stand is plain http: the browser drops them (measured 02.11: cookies [], /adv/session 401,
  // no cookie sent). HTTPS has no such gap; on http the crowd carries them for the page's own calls, the node still checks them all.
  if (BASE.startsWith("http:")) {
    const jar = new Map();
    await cab.route(() => true, async (route) => {
      const q = route.request();
      if (!["fetch", "xhr"].includes(q.resourceType())) return route.continue();
      const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
      const res = await route.fetch({ headers: cookie ? { ...q.headers(), cookie } : q.headers() });
      for (const h of res.headersArray()) {
        if (h.name.toLowerCase() !== "set-cookie") continue;
        const [, k, v] = /^([^=]+)=([^;]*)/.exec(h.value) ?? [];
        if (!k) continue;
        if (/max-age=0/i.test(h.value) || v === "") jar.delete(k); else jar.set(k, v);
      }
      await route.fulfill({ response: res });
    });
  }
  const adv = await cab.newPage();
  const shot = async (pg, name) => pg.screenshot({ path: `${OUT}/shots/venue-${name}.png` }).catch(() => {});
  let redirect = null;
  try {
    await adv.goto(`${BASE}/adv`);
    await adv.fill('[data-testid="adv-email"] input, input[data-testid="adv-email"]', email);
    await adv.fill('[data-testid="adv-contact"] input, input[data-testid="adv-contact"]', "Лена, +357 99 111111");
    // screen 148 against the archive at 390/820/1440 (the same pairs the person's blocks take)
    if (process.env.WIDE_PAIRS === "1") { mkdirSync(`${OUT}/pairs`, { recursive: true }); await widePair(adv, "cab-sign-in", `${OUT}/pairs`); }
    await adv.click('[data-testid="adv-send"]');
    // the cabinet's views have addresses (owner 07.11.2026): «check your inbox» is /adv/sent and a reload keeps it
    await adv.waitForFunction(() => location.pathname === "/adv/sent", null, { timeout: 10000 }).catch(() => {});
    if (new URL(adv.url()).pathname !== "/adv/sent") throw new Error(`after «send» the address is ${new URL(adv.url()).pathname}, not /adv/sent`);
    await adv.reload(); await adv.waitForSelector('[data-screen="cabinet-sent"]', { timeout: 10000 }).catch(() => { throw new Error("a reload on /adv/sent did not keep «check your inbox»"); });
    // screens 149 (check your inbox) and 150 (link expired) against the archive at 390/820/1440 (owner /go 07.11.2026 «дальше»)
    if (process.env.WIDE_PAIRS === "1") {
      // the archive draws these in the day theme (png/*-kypros-day); «when» follows the sun by default, so at night the
      // pair compared a dark shot with a light mockup (run 07.11 22:00, scores 64-70): day is set for the pair only
      await adv.evaluate(() => localStorage.setItem("theme-when:sosed", "day"));
      await adv.reload(); await adv.waitForSelector('[data-screen="cabinet-sent"]', { timeout: 10000 });
      await widePair(adv, "cab-sent", `${OUT}/pairs`);
      await adv.goto(`${BASE}/adv/expired`);
      await adv.waitForSelector('[data-screen="cabinet-expired"]', { timeout: 10000 }).catch(() => { throw new Error("/adv/expired did not draw «link expired»"); });
      await widePair(adv, "cab-expired", `${OUT}/pairs`);
    }
    // «link expired» is drawn for any answer but 204 (Cabinet.tsx), a 429 or a failed call too: the answer goes into the line (run flow-1102-121801)
    let session = "no POST /adv/session seen";
    adv.on("response", async (r) => { if (r.request().method() === "POST" && new URL(r.url()).pathname === "/adv/session") session = `POST /adv/session ${r.status()} ${(await r.text().catch(() => "")).slice(0, 80)}`; });
    adv.on("requestfailed", (r) => { if (new URL(r.url()).pathname === "/adv/session") session = `POST /adv/session failed: ${r.failure()?.errorText}`; });
    await adv.goto(`${BASE}/adv/enter#${await letterToken(email)}`);
    await adv.click('[data-testid="venue-add-open"]', { timeout: 15000 }).catch((e) => { throw new Error(`${e.message.split("\n")[0]} | ${session}`); });
    if (new URL(adv.url()).pathname !== "/adv/add-venue") throw new Error(`«add a venue» is at ${new URL(adv.url()).pathname}, not /adv/add-venue`);
    await adv.fill('[data-testid="venue-name-input"] input, input[data-testid="venue-name-input"]', venueName);
    await adv.fill('[data-testid="venue-address"] input, input[data-testid="venue-address"]', "Анексартисиас 7, Лимасол");
    const at = fotis?.place ?? { lat: 34.6786, lon: 33.0413 };
    await adv.fill('[data-testid="venue-point"] input, input[data-testid="venue-point"]', `${at.lat.toFixed(5)}, ${at.lon.toFixed(5)}`);
    await adv.click('[data-testid="venue-radius-1000"]').catch(() => {});
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-add-venue", `${OUT}/pairs`); // screen 152 at 390/820/1440
    await adv.click('[data-testid="venue-add"]');
    const tile = adv.locator('[data-testid="venue-tile"]').filter({ hasText: venueName });
    await tile.waitFor({ timeout: 15000 });
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-venues", `${OUT}/pairs`); // screen 151 at 390/820/1440
    await tile.click();
    await adv.locator('[data-screen="cabinet-verify"]').waitFor({ timeout: 10000 });
    await adv.locator('[data-testid="venue-envelope"]').click();
    await adv.locator('[data-screen="cabinet-verify"] input[data-testid="venue-code"]:not([disabled])').waitFor({ timeout: 10000 });
    await shot(adv, "a-envelope");
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-verify", `${OUT}/pairs`); // screen 154 at 390/820/1440
    vstep("а cabinet: sign-in by letter, venue, envelope", true, `status «${await adv.locator('[data-screen="cabinet-verify"]').getAttribute("data-status")}»`);
  } catch (e) { vstep("а cabinet: sign-in by letter, venue, envelope", false, String(e).split("\n")[0].slice(0, 200)); await shot(adv, "a-fail"); await cab.close(); return; }

  let code = null;
  const pan = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    await pan.addInitScript((t) => localStorage.setItem("panel_jwt", t), await panelToken());
    const pp = await pan.newPage();
    await pp.goto(`${PANEL}/envelopes`);
    const erow = pp.locator('[data-testid="envelope-row"], tr').filter({ hasText: venueName }).first();
    await erow.waitFor({ timeout: 20000 });
    code = (await erow.locator('[data-testid="envelope-row-code"]').innerText()).trim();
    await erow.locator('[data-testid="envelope-sent"]').click();
    await pp.waitForTimeout(1500); await pp.screenshot({ path: `${OUT}/shots/venue-b-panel.png` }).catch(() => {});
    vstep("б panel: the moderator reads the code, marks the envelope sent", !!code, `code ${code ? "read" : "missing"}`);
  } catch (e) { vstep("б panel: the moderator reads the code, marks the envelope sent", false, String(e).split("\n")[0].slice(0, 200)); }
  await pan.close();
  if (!code) { await cab.close(); return; }

  try {
    await adv.fill('input[data-testid="venue-code"]', code);
    await adv.click('[data-testid="venue-verify"]');
    const tile = adv.locator('[data-testid="venue-tile"]').filter({ hasText: venueName });
    await tile.waitFor({ timeout: 10000 });
    // the list reloads after the proof: wait for the tile's new status, not the first paint
    await adv.locator('[data-testid="venue-tile"][data-status="verified"]').filter({ hasText: venueName }).waitFor({ timeout: 10000 }).catch(() => {});
    const st = await tile.getAttribute("data-status");
    vstep("в venue types the code → verified", st === "verified", `status «${st}»`);
    // screen 153: the proved venue's tile opens its place code (the app's place QR at the venue's point)
    await adv.locator('[data-testid="venue-tile"][data-status="verified"]').first().click({ timeout: 10000 });
    await adv.locator('[data-screen="cabinet-place-qr"]').waitFor({ timeout: 10000 });
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-place-qr", `${OUT}/pairs`); // screen 153 at 390/820/1440
    const qrAt = (await adv.locator('[data-testid="qr-code"]').getAttribute("data-link")) ?? "";
    vstep("в2 place code opens from the proved venue", /\/location#p=-?\d+\.-?\d+[&]s=[1-5]$/.test(qrAt), qrAt.replace(/^https?:\/\/[^/]+/, ""));
    await adv.click('[data-testid="cab-back"]');
    await adv.click('[data-testid="cab-tab-offers"], [data-testid="cab-rail-offers"]').catch(() => {});
    await adv.locator('[data-screen="cabinet-offers"]').waitFor({ timeout: 10000 });
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-offers", `${OUT}/pairs`); // screen 156 at 390/820/1440
    await adv.click('[data-testid="offer-new"]', { timeout: 10000 });
    await adv.fill('[data-testid="offer-text"] input, [data-testid="offer-text"] textarea, input[data-testid="offer-text"], textarea[data-testid="offer-text"]', text);
    await adv.click('[data-testid="offer-kind-minus20"]');
    await adv.click('[data-testid="offer-for-two"]');
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-new-offer", `${OUT}/pairs`); // screen 155 at 390/820/1440
    await adv.click('[data-testid="offer-more"]'); // promo and link sit behind «more» (Offers.tsx)
    await adv.fill('[data-testid="offer-promo"] input, input[data-testid="offer-promo"]', `KOFE${RUN.toUpperCase()}`);
    await adv.fill('[data-testid="offer-url"] input, input[data-testid="offer-url"]', "https://put.example/menu");
    await adv.click('[data-testid="offer-publish"]');
    await adv.locator('[data-testid="offer-published"]').waitFor({ timeout: 15000 });
    redirect = /\/o\/(\S+)/.exec(await adv.locator('[data-testid="offer-published-link"]').innerText())?.[1] ?? null;
    await shot(adv, "g-published");
    vstep("г offer with a link and a promo code published", !!redirect, redirect ? `link /o/${redirect}` : "no link in the cabinet");
    // screen 157: the published offer's tile opens its numbers (the link's visits, complaints, the circle)
    await adv.click('[data-testid="offer-to-list"]');
    await adv.locator('[data-testid="offer-tile"]').first().click({ timeout: 10000 });
    await adv.locator('[data-screen="cabinet-offer-stats"]').waitFor({ timeout: 10000 });
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-offer-stats", `${OUT}/pairs`); // screen 157 at 390/820/1440
    vstep("г2 offer's numbers open from its tile", true, `visits ${await adv.locator('[data-testid="stat-a"]').innerText()}, complaints ${await adv.locator('[data-testid="stat-b"]').innerText()}`);
    // screen 158 cab-offer-stopped: the node hides an offer only on counting reports from people older than a day
    // (routes/offer_links.ts), never in a fresh run; the list's answer is read from the node and its status set to hidden
    if (process.env.WIDE_PAIRS === "1") {
      await adv.route("**/adv/offers", async (r) => {
        // the reload loads the page itself at /adv/offers too: only the app's data call is rewritten (flowC2 15.11: HTML parsed as JSON)
        if (r.request().method() !== "GET" || !["fetch", "xhr"].includes(r.request().resourceType())) return r.continue();
        const res = await r.fetch(); const body = await res.json();
        await r.fulfill({ response: res, json: { ...body, items: (body.items ?? []).map((o) => ({ ...o, status: "hidden" })) } });
      });
      await adv.reload(); await adv.locator('[data-testid="offer-tile"]').first().click({ timeout: 15000 });
      const stopped = await adv.locator('[data-screen="cabinet-offer-stopped"]').waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
      if (stopped) await widePair(adv, "cab-offer-stopped", `${OUT}/pairs`); // screen 158 at 390/820/1440
      await adv.unroute("**/adv/offers");
      vstep("г3 a hidden offer opens on 158", stopped, stopped ? "cabinet-offer-stopped" : `screen ${await adv.locator("[data-screen]").first().getAttribute("data-screen").catch(() => "?")}`);
    }
    // screen 159: the account (the archive's phone draws no way in, the rail does at 820/1440; the address /adv/account)
    await adv.goto(new URL("account", adv.url().replace(/[^/]*$/, "")).href);
    await adv.locator('[data-screen="cabinet-account"]').waitFor({ timeout: 10000 });
    if (process.env.WIDE_PAIRS === "1") await widePair(adv, "cab-account", `${OUT}/pairs`); // screen 159 at 390/820/1440
    const mail = await adv.locator('[data-testid="account-email"]').innerText();
    vstep("г3 account shows the session's e-mail", /@/.test(mail), mail.replace(/\s+/g, " ").slice(0, 80));
  } catch (e) { vstep("в–г verify and publish", false, String(e).split("\n")[0].slice(0, 200)); await shot(adv, "g-fail"); }

  if (fotis && redirect) {
    try {
      // The node shows an offer only after ten phrases on the first page (relay/node/src/routes/feed.ts venueOffers): the neighbours fill the page, or screen 62 is never met. Up to all four live slots each: the age band hides most of the crowd from one viewer (feed.ts bandSql).
      const fill = [];
      for (const q of people.filter((x) => x.alive && x !== fotis)) for (const n of [1, 2, 3, 4]) fill.push(await compose(q, `${RUN} сосед ${q.i} зовёт, раз ${n}`).then((a) => a?.status ?? "sent").catch(() => "failed"));
      console.log(`venue: filler phrases ${fill.join(" ")}`);
      // What the node itself answered, so a missing offer is told apart: not sent, or sent and not drawn.
      const answers = [];
      const listen = (r) => { if (new URL(r.url()).pathname === "/feed" && r.request().method() === "GET") r.json().then((b) => answers.push(`${r.status()} ${(b.items ?? []).map((i) => (i.kind ?? "?")[0]).join("")} used ${b.radius_used ?? "-"}`)).catch(() => {}); };
      fotis.page.on("response", listen);
      await tab(fotis, "me", "me"); await tab(fotis, "feed", "feed"); await fotis.page.waitForTimeout(2000);
      fotis.page.off("response", listen);
      console.log(`venue: GET /feed after the fill: ${answers.join(" | ") || "no request"}; place ${JSON.stringify(fotis.place ?? null)}`);
      const card = fotis.page.locator('[data-testid="card"]').filter({ hasText: text });
      const seenIt = await card.count();
      console.log(`venue: Fotis sees ${await fotis.page.locator('[data-testid="card"]').count()} tiles, the offer ${seenIt}`);
      const hasPromo = seenIt ? await card.first().locator('text=/KOFE/').count() : 0;
      await fotis.page.screenshot({ path: `${OUT}/shots/venue-d-feed.png` }).catch(() => {});
      vstep("д Fotis meets the offer in the feed", !!seenIt, seenIt ? "card shown" : "not in his feed");
      // Screen 62 on the real node at the three widths; the viewport is put back for the rest of the run.
      if (seenIt) {
        const pg = fotis.page, was = pg.viewportSize();
        await card.first().locator('[data-testid="card-open"]').click();
        await pg.waitForSelector('[data-screen="card"]', { timeout: 10000 });
        const seen = [];
        for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
          await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(2000); // past the card's entering motion: at 700 ms the 390 shot was still dark
          await pg.screenshot({ path: `${OUT}/shots/offer-card-${w}.png` }).catch(() => {});
          const has = async (id) => (await pg.locator(`[data-screen="card"] [data-testid="${id}"]:visible`).count()) > 0;
          const wide = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          seen.push(`${w}: venue ${await has("offer-venue")}, discount ${await has("offer")}, link ${await has("offer-link")}, hand ${await has("like")}, overflow ${wide}`);
        }
        const code = await pg.locator('[data-screen="card"] [data-testid="conditions"]:visible').innerText().catch(() => "");
        vstep("д the promo code is on the card", /KOFE/.test(code), code || "no terms line");
        const ok = seen.every((l) => !/false/.test(l) && /overflow 0$/.test(l));
        vstep("д screen 62 stands at 390, 820, 1440", ok, seen.join("; "));
        if (was) await pg.setViewportSize(was);
        // Screen 61: «Say it with this offer» opens «New phrase» with this offer picked and its chip on the phrase; Back to the card.
        try {
          await pg.locator('[data-screen="card"] [data-testid="like"]:visible').first().click();
          await pg.waitForSelector('[data-screen="composer"][data-state="offer"]', { timeout: 10000 });
          await pg.waitForTimeout(1500);
          await pairShot(fotis, "composer-offer", true);
          const lit = await pg.locator('[data-testid="composer-offer"][aria-checked="true"]').innerText().catch(() => "");
          const chip = await pg.locator('[data-testid="composer-chip"]').innerText().catch(() => "");
          vstep("д screen 61: the offer picked, its chip on the phrase", lit.includes(text.slice(0, 12)) && /KOFE|%|·/.test(chip), `lit «${lit.slice(0, 40)}», chip «${chip}»`);
          // Back: the card again where the feed stays under the composer (wide), the feed on a phone; the menu below needs the card
          await pg.goBack(); await pg.waitForSelector('[data-screen="card"], [data-screen="feed"]', { timeout: 10000 });
          if (!(await pg.locator('[data-screen="card"]').count())) { await card.first().locator('[data-testid="card-open"]').click(); await pg.waitForSelector('[data-screen="card"]', { timeout: 10000 }); }
        } catch (e) { vstep("д screen 61: the offer picked, its chip on the phrase", false, String(e).slice(0, 160)); }
        // е: the menu's third row opens the landing's report page with the offer. The landing is not on the stand: the same file is served here,
        // never the live site. No e-mail: the page must give a reference.
        try {
          await pg.locator('[data-screen="card"] [data-testid="more-menu"]:visible').click();
          await pg.waitForTimeout(800); await pg.screenshot({ path: `${OUT}/shots/venue-e-menu.png` }).catch(() => {});
          await fotis.ctx.route(/\/report\.html/, (r) => r.fulfill({ contentType: "text/html", body: readFileSync("/tests/report.html", "utf8") }));
          await fotis.ctx.route(/\/config\.js/, (r) => r.fulfill({ contentType: "text/javascript", body: `window.__XOR_CONFIG__={reportUrl:${JSON.stringify(BASE)}}` }));
          const opened = fotis.ctx.waitForEvent("page", { timeout: 10000 });
          await pg.locator('[data-testid="card-more"] [data-testid="block"]').click();
          const popup = await opened;
          const asked = new URL(popup.url());
          const form = await fotis.ctx.newPage();
          await popup.close();
          await form.goto(`${BASE}/report.html${asked.search}`);
          const kind = await form.locator("#kind").inputValue(), target = await form.locator("#targetId").inputValue();
          await form.fill("#reason", `${RUN} скидку не дали`);
          await form.check("#bona");
          const sent = form.waitForResponse((x) => new URL(x.url()).pathname === "/report", { timeout: 10000 });
          await form.click("#send");
          const res = await sent;
          const told = await form.locator("#result .ref").innerText({ timeout: 5000 }).catch(() => "");
          await form.screenshot({ path: `${OUT}/shots/venue-e-report.png` }).catch(() => {});
          await form.close();
          vstep("е «no discount given»: menu → report page, no e-mail, a code", kind === "offer" && !!target && res.status() === 202 && /^[0-9a-f]{8}$/.test(told), `kind ${kind}, id ${target.slice(0, 8)}, POST ${res.status()}, code ${told || "none"}, asked ${asked.origin}`);
        } catch (e) { vstep("е «no discount given»: menu → report page, no e-mail, a code", false, String(e).split("\n")[0].slice(0, 200)); }
        await pg.keyboard.press("Escape").catch(() => {});
        await pg.locator('[data-screen="card"] [data-testid="like"]:visible').click();
        const composes = await pg.waitForSelector('[data-screen="composer"]', { timeout: 8000 }).then(() => true).catch(() => false);
        vstep("д «Say it with this offer» opens composing", composes, composes ? "composer" : "no composer");
        await pg.goBack().catch(() => {});
      }
      const exit = await fotis.ctx.newPage();
      await exit.goto(`${BASE}/o/${redirect}`);
      const st = await exit.locator('[data-screen="offer"] [data-testid="go"]').waitFor({ timeout: 15000 }).then(() => "ok").catch(() => null);
      const go = exit.waitForResponse((r) => new URL(r.url()).pathname === `/o/${redirect}/go`, { timeout: 10000 }).catch(() => null);
      await exit.click('[data-testid="go"]').catch(() => {});
      const res = await go;
      await exit.screenshot({ path: `${OUT}/shots/venue-d-exit.png` }).catch(() => {});
      vstep("д the link's exit page and the redirect", st === "ok" && !!res && res.status() < 400, `exit page ${st ?? "did not open"}; /go ${res ? res.status() : "no request"}`);
      await exit.close();
    } catch (e) { vstep("д feed and link", false, String(e).split("\n")[0].slice(0, 200)); }
  }
  if (redirect) {
    // ж: two people report the link (Offer.tsx «report», an identity open on the page), the third tap must get 410
    const codes = [];
    for (const p of people.filter((q) => q.alive && [4, 5].includes(q.i))) {
      // The same tab (owner 02.11): the exit from the card, with the identity open.
      const pg = p.page;
      await tab(p, "me", "me"); await tab(p, "feed", "feed"); await pg.waitForTimeout(1500);
      const tile = pg.locator('[data-testid="card"]').filter({ hasText: text });
      await tile.first().locator('[data-testid="card-open"]').click({ timeout: 10000 }).catch(() => {});
      await pg.locator('[data-testid="offer-link"]:visible').click({ timeout: 10000 }).catch(() => {});
      const r = pg.waitForResponse((x) => new URL(x.url()).pathname === `/o/${redirect}/report`, { timeout: 10000 }).catch(() => null);
      await pg.click('[data-testid="report"]', { timeout: 10000 }).catch(() => {});
      const res = await r; codes.push(res ? res.status() : "no report button");
      await pg.goBack().catch(() => {}); await pg.goBack().catch(() => {});
    }
    const after = await fetch(`http://node:8080/o/${redirect}/go`, { redirect: "manual" }).then((r) => r.status).catch((e) => String(e).slice(0, 60));
    // Fresh people do not count (routes/offer_links.ts report: written before yesterday); burning at two counting reports is relay/node/test/offer_report.test.ts.
    vstep("ж reports from people new today are taken and do not burn the link", codes.every((c) => c === 202) && after === 302, `reports ${codes.join(", ")}; then /go ${after}`);
  }
  await cab.close();
}

// The composer, one phrase: the node's answer to POST /feed and what the composer says (refused, counter, live-left).
async function compose(p, text) {
  const pg = p.page;
  await tab(p, "feed", "feed");
  await pg.locator('[data-testid="write"]:visible, [data-testid="rail-say"]:visible, [data-testid="quiet-say"]:visible').first().click(); await pg.waitForSelector('[data-testid="text"]');
  await pg.fill('[data-testid="text"]', text);
  const send = pg.locator('[data-testid="send"]');
  if (!(await send.isEnabled())) {
    const why = await pg.locator('[data-testid="counter"], [data-testid="live-left"]').allInnerTexts();
    await pg.click('[data-testid="composer-back"]').catch(() => pg.goBack());
    return { status: "send disabled", said: why.join(" | ") };
  }
  const r = pg.waitForResponse((x) => x.request().method() === "POST" && new URL(x.url()).pathname === "/feed", { timeout: 30000 }).catch(() => null);
  await send.click();
  const res = await r;
  await pg.waitForTimeout(1500);
  const said = (await pg.locator('[data-testid="refused"]:visible, [data-testid="error"]:visible').allInnerTexts()).join(" | ");
  if (await pg.locator('[data-testid="composer-back"]').count()) await pg.click('[data-testid="composer-back"]').catch(() => {});
  return { status: res ? res.status() : "no POST", said };
}

// feed.live.slots 4: Fotis has one phrase out; four more, the fifth live one must be refused.
async function phraseFlood(p) {
  const got = [];
  for (let k = 2; k <= 5; k++) got.push(await compose(p, say(p, `ещё фраза ${k}: кто играет в теннис?`)));
  const last = got.at(-1);
  p.limits.push({ limit: "feed.live.slots 4", hit: last.status !== 200 && !!last.said, note: got.map((g, k) => `#${k + 2} ${g.status}${g.said ? ` «${g.said.slice(0, 80)}»` : ""}`).join("; ") });
  return got.map((g) => g.status).join(" ");
}

// phrase.length 128: a 129-grapheme phrase must not go out.
async function phraseTooLong(p) {
  const g = await compose(p, say(p, "длинная ").padEnd(129, "а"));
  p.limits.push({ limit: "phrase.length 128", hit: g.status !== 200, note: `129 graphemes: ${g.status}${g.said ? ` «${g.said.slice(0, 80)}»` : ""}` });
  return String(g.status);
}

// moderation.refusals.pause 5 → 15 min: five phrases the model refuses (a contact outside the app, moderation-path.spec.ts),
// then a sixth, which the pause must hold back.
async function refusals(p) {
  const got = [];
  for (let k = 1; k <= 6; k++) got.push(await compose(p, `${RUN} пиши в тг, договоримся ${"абвгде"[k - 1]}`));
  const sixth = got.at(-1);
  p.limits.push({ limit: "moderation.refusals.pause 5", hit: /пауз|минут|pause/i.test(sixth.said) || sixth.status === 429, note: got.map((g, k) => `#${k + 1} ${g.status}${g.said ? ` «${g.said.slice(0, 60)}»` : ""}`).join("; ") });
  return got.map((g) => g.status).join(" ");
}

// Open the card of a crowd member's phrase in this person's feed.
async function openCard(p, of) {
  const pg = p.page;
  await tab(p, "feed", "feed");
  await pg.waitForTimeout(1200);
  const card = pg.locator('[data-testid="card"] [data-testid="card-open"]').filter({ hasText: `${RUN} ${NAMES[of]}:` }).first();
  if (!(await card.count())) throw new Error(`${NAMES[of]}'s phrase is not in ${NAMES[p.i]}'s feed`);
  await card.click();
  await pg.waitForSelector('[data-screen="card"]', { timeout: 10000 });
}

async function cardMenu(p, item) {
  const pg = p.page;
  // «…» on the phrase is more-menu (feed-card.tsx); card-more is the sheet it opens (run flow-1026-110213: 5 of 5 menus timed out)
  await pg.locator('[data-screen="card"] [data-testid="more-menu"]').first().click();
  await pg.click(`[data-testid="${item}"]`);
}

// A DSA art. 16 notice on a phrase: reasons and the declaration, then the node's 202 (report-phrase.spec.ts).
async function notice(p, of) {
  const pg = p.page;
  await openCard(p, of);
  await cardMenu(p, "notice");
  const r = pg.waitForResponse((x) => new URL(x.url()).pathname === "/report", { timeout: 15000 }).catch(() => null);
  // screen 57 (feed-card.tsx): a reason chip, the note, the good-faith tick (a role=checkbox row, not an input)
  await pg.click('[data-testid="notice-rude"]');
  await pg.fill('[data-testid="notice-reason"]', `${RUN} оскорбляет соседей, прошу проверить`);
  await pg.click('[data-testid="notice-bona"]');
  await pg.click('[data-testid="notice-send"]');
  const res = await r;
  if (!res || res.status() !== 202) throw new Error(`notice: ${res ? res.status() : "no POST /report"}`);
  // newdesign4 58 notice-sent: the card's «noticed» panel (feed-card.tsx panel === "noticed"), at three widths under WIDE_PAIRS
  await pg.waitForTimeout(800);
  await pairShot(p, "notice-sent", true);
  return `notice on ${NAMES[of]}'s phrase: 202`;
}

async function hideAndRestore(p, of) {
  const pg = p.page;
  await openCard(p, of);
  await cardMenu(p, "hide");
  await pg.waitForTimeout(1200);
  await tab(p, "feed", "feed");
  const still = await pg.locator('[data-testid="card"] [data-testid="card-open"]').filter({ hasText: `${RUN} ${NAMES[of]}:` }).count();
  if (still) throw new Error(`hidden, yet ${NAMES[of]}'s phrase is still in the feed`);
  await tab(p, "me", "me");
  await pg.click('[data-testid="me-hub-visibility"]');
  // the visibility screen lists the hidden ones itself with «Bring back» (flowCH9 shot 00-Anna-16-hide); the old «hidden» tile only when it is there
  await pg.locator('[data-testid="me-hidden"]:visible').first().click({ timeout: 3000 }).catch(() => {});
  const restore = pg.locator('[data-testid="hidden-restore"]').first();
  if (!(await restore.waitFor({ timeout: 10000 }).then(() => true, () => false))) throw new Error("nothing on the «hidden» screen");
  await restore.click(); await pg.waitForTimeout(1000);
  return `hid ${NAMES[of]}'s phrase, it left the feed, brought it back`;
}

async function blockAndLift(p, of) {
  const pg = p.page;
  await openCard(p, of);
  await cardMenu(p, "block");
  await pg.click('[data-testid="block-yes"]');
  await pg.waitForTimeout(1500);
  await tab(p, "chats", "inbox");
  await tab(p, "me", "me");
  await pg.click('[data-testid="me-hub-visibility"]');
  // the visibility screen lists the blocked ones itself (as hide, flowCHb); the «blocked» tile only when it is there
  await pg.locator('[data-testid="me-blocked"]:visible').first().click({ timeout: 3000 }).catch(() => {});
  const lift = pg.locator('[data-testid="blocked-lift"]').first();
  if (!(await lift.waitFor({ timeout: 10000 }).then(() => true, () => false))) throw new Error("nothing on the «blocked» screen");
  await lift.click(); await pg.waitForTimeout(1000);
  return `blocked ${NAMES[of]}, the block is listed, lifted`;
}

// Every screen in depth has its address (owner 07.11.2026): Me → visibility writes /me/hub-visibility, which lists the
// blocked ones; a reload (within the grace) stays there; Back is one step up, to /me.
async function meRoutes(p) {
  const pg = p.page;
  const at = () => new URL(pg.url()).pathname;
  const want = async (path, sel) => {
    await pg.waitForFunction((x) => location.pathname === x, path, { timeout: 8000 }).catch(() => {});
    if (at() !== path) throw new Error(`address ${at()}, not ${path}`);
    // me-blocked-list is display: contents (no box of its own), Playwright never calls it visible: attached for it only
    const state = sel && sel.includes("me-blocked-list") ? "attached" : "visible";
    if (sel && !(await pg.locator(sel).first().waitFor({ state, timeout: 10000 }).then(() => true, () => false))) throw new Error(`${path} shows no ${sel}`);
  };
  await tab(p, "me", "me");
  // the blocked list sits on the visibility screen itself (archive 130; the «blocked» tile was removed 18.11.2026)
  await pg.click('[data-testid="me-hub-visibility"]'); await want("/me/hub-visibility", '[data-testid="me-blocked-list"]');
  const shown = await pg.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => null);
  await pg.reload(); await want("/me/hub-visibility", '[data-testid="me-blocked-list"]');
  const after = await pg.locator("main[data-screen]").first().getAttribute("data-screen", { timeout: 15000 }).catch(() => null);
  if (after !== shown) throw new Error(`a reload on /me/hub-visibility showed «${after}», not «${shown}»`);
  await pg.goBack(); await want("/me", '[data-testid="me-hub-visibility"]');
  return `/me/hub-visibility («${shown}») lists the blocked, reload stays, Back → /me`;
}

// Name and age: a 25-grapheme name (name.length 24) and the age down across 20/21 (docs/chat_RU.md §8.3) must be refused.
async function editMe(p) {
  const pg = p.page;
  await tab(p, "me", "me");
  await pg.click('[data-testid="me-name"]'); // the «Edit» button; the h1 me-name-age above it opens nothing (run flow-1026-163934)
  const name = pg.locator('[data-testid="edit-name"] input, input[data-testid="edit-name"]').first();
  await name.waitFor({ timeout: 10000 });
  await name.fill("Е".repeat(25));
  const kept = [...(await name.inputValue())].length;
  const left = await pg.locator('[data-testid="edit-left"]').innerText().catch(() => "");
  p.limits.push({ limit: "name.length 24", hit: kept <= 24 || !(await pg.locator('[data-testid="edit-save"]').isEnabled()), note: `typed 25, field kept ${kept}${left ? `, «${left}»` : ""}` });
  await name.fill(NAMES[p.i]);
  const age = pg.locator('[data-testid="edit-age"] input, input[data-testid="edit-age"]').first();
  await age.fill("20");
  const r = pg.waitForResponse((x) => x.request().method() === "PATCH" && new URL(x.url()).pathname === "/identities/me", { timeout: 10000 }).catch(() => null);
  const can = await pg.locator('[data-testid="edit-save"]').isEnabled();
  if (can) await pg.click('[data-testid="edit-save"]');
  const res = can ? await r : null;
  const err = await pg.locator('[data-testid="error"]:visible').first().innerText({ timeout: 2000 }).catch(() => "");
  p.limits.push({ limit: "age 21 → 20", hit: !can || (res && res.status() >= 400), note: `${can ? `PATCH ${res ? res.status() : "none"}` : "«save» disabled"}${err ? `, «${err.split("\n")[0]}»` : ""}` });
  await pg.goBack().catch(() => {});
  return "name and age tried";
}

async function tour(p) {
  const pg = p.page;
  await tab(p, "me", "me");
  // «Me» at every width of the crowd, for the sheets of docs/newdesign3 (square hub tiles, 28.10)
  mkdirSync(`${OUT}/pairs`, { recursive: true });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: `${OUT}/pairs/me-${pg.viewportSize().width}.png` }).catch(() => {});
  if (process.env.WIDE_PAIRS === "1" && p.i === 0) await widePair(pg, "me", `${OUT}/pairs`);
  for (const sub of ["me-place"]) {
    await pg.locator(`[data-testid="${sub}"]`).scrollIntoViewIfNeeded(); await pg.click(`[data-testid="${sub}"]`);
    await pg.waitForTimeout(900); await pg.goBack().catch(() => {}); await pg.waitForTimeout(600);
  }
  return "me and place";
}

// The move (newdesign4 11 arrival-1): the first person asks for a code on their device (Me → Move, the PIN), a second
// device of theirs types it on the arrival screen, both see the same check, the first approves, the second sets a new PIN.
async function moveDevice(p, browser) {
  const pg = p.page;
  // the second device first: its arrival screen is drawn and shot on a trial code, since a real one lives a minute
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "ru-RU",
    extraHTTPHeaders: { "x-origin-token": process.env.ORIGIN_TOKEN ?? "web-test-origin-token", "x-client-ip": `10.25.${RUN.charCodeAt(0) % 200}.1` } });
  await ctx.addInitScript(() => { try { localStorage.setItem("lang-asked", "1"); } catch {} });
  const b = await ctx.newPage();
  const heard = [];
  b.on("response", (r) => { if (r.request().method() !== "GET") heard.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
  try {
    await b.goto(BASE + "/");
    await b.click('[data-testid="start"]');
    await b.click('[data-testid="arrive"]');
    const field = b.locator('[data-testid="arrive-code"]');
    await field.waitFor({ timeout: 10000 });
    // four typed: the first box is done, the second is the current one, the third waits
    await field.pressSequentially("K7QM");
    const typed = await b.locator('[data-screen="arrival"][data-state="code"]').innerText();
    if (!/K\s*7\s*Q[\s\S]*M/.test(typed)) throw new Error(`the boxes do not show what was typed: «${typed.slice(0, 80)}»`);
    if (process.env.WIDE_PAIRS === "1") await widePair(b, "arrival-1", `${OUT}/pairs`); // screen 11 at 390/820/1440
    await field.fill("");

    await tab(p, "me", "me");
    await pg.click('[data-testid="me-hub-security"]');
    await pg.click('[data-testid="me-move"]');
    await pg.locator('[data-testid="move-pin"]').first().fill(PIN);
    // the phone asks with «Get a one-time code»; the pane asks by itself on the sixth digit
    const go = pg.locator('[data-testid="move-go"]:visible');
    if (await go.count()) await go.first().click();
    const shown = pg.locator('[data-testid="move-code"]:visible').first();
    await shown.waitFor({ timeout: 60000 });
    const code = (await shown.innerText()).replace(/[^0-9A-Z]/gi, "").toUpperCase();
    if (code.length !== 9) throw new Error(`move code is «${code}», not nine signs`);
    if (process.env.WIDE_PAIRS === "1") await widePair(pg, "departure-2", `${OUT}/pairs`); // screen 139 at 390/820/1440

    // the ninth sign sends the code: no button on arrival-1
    await field.pressSequentially(code);
    await b.locator('[data-testid="arrive-check"]:visible').first().waitFor({ timeout: 30000 });
    const theirs = (await b.locator('[data-testid="arrive-check-sign"]:visible').allInnerTexts()).join("").replace(/\s/g, "");
    if (process.env.WIDE_PAIRS === "1") await widePair(b, "arrival-2", `${OUT}/pairs`); // screen 12 at 390/820/1440
    const mine = (await pg.locator('[data-testid="move-check"]:visible').first().innerText({ timeout: 30000 })).replace(/\s/g, "");
    if (theirs !== mine) throw new Error(`checks differ: «${theirs}» and «${mine}»`);
    if (process.env.WIDE_PAIRS === "1") await widePair(pg, "departure-3", `${OUT}/pairs`); // screen 140 at 390/820/1440
    await pg.locator('[data-testid="move-yes"]:visible').first().click();
    if (process.env.WIDE_PAIRS === "1") {   // screen 141: the old device let go
      const done = await pg.waitForSelector('[data-screen="departure"][data-state="approved"]', { timeout: 30000 }).then(() => true).catch(() => false);
      if (!done) throw new Error("departure-done: the old device did not show «moved» after yes");
      await widePair(pg, "departure-done", `${OUT}/pairs`);
    }
    // screen 13: the PIN, then its repeat in the same six places
    const pinRow = b.locator('[data-testid="arrive-pin"]');
    await pinRow.pressSequentially("271");
    if (process.env.WIDE_PAIRS === "1") await widePair(b, "arrival-3", `${OUT}/pairs`); // screen 13 at 390/820/1440
    await pinRow.click(); await pinRow.press("End");   // the drawing changed with the width: the field is new, its caret where the click fell
    await pinRow.pressSequentially("828");
    await pinRow.pressSequentially("271828");
    await b.waitForSelector('[data-screen]:not([data-screen="arrival"])', { timeout: 120000 });
    const at = await b.locator("[data-screen]").first().getAttribute("data-screen");
    return `trial K7QM on 11 shown in the boxes, real code sent by its ninth sign, checks match ${theirs}, arrived at ${at}`;
  } catch (e) {
    await b.screenshot({ path: `${OUT}/move-second-device.png` }).catch(() => {});
    throw new Error(`${e.message.split("\n")[0]}; second device heard: ${heard.join(", ")}`);
  } finally { await ctx.close(); }
}

// ONLY=feed,talk runs just those blocks (register and place always run: every later block stands on them); empty runs all.
const ONLY = new Set((process.env.ONLY ?? "").split(",").map((s) => s.trim()).filter(Boolean));
export const BLOCK = (name) => name === "register" || name === "place" ? "base"
  : /^(say|feed-seen|like|hide|phrase-|refusals|notice)/.test(name) ? "feed"
  : /^(talk|converse|block|rekey)/.test(name) ? "talk"
  : /^(game|table)/.test(name) ? "games"
  : /^(edit-me|me-tour)/.test(name) ? "me" : name === "move" ? "move" : "other";
// a chat needs a like first, so «talk» brings the feed with it
const wanted = (name) => ONLY.size === 0 || BLOCK(name) === "base" || ONLY.has(BLOCK(name)) || (BLOCK(name) === "feed" && ONLY.has("talk"));

async function phase(people, name, fn, only = () => true, batch = people.length) {
  if (!wanted(name)) return;
  const list = people.filter((p) => p.alive && only(p));
  for (let k = 0; k < list.length; k += batch) await Promise.all(list.slice(k, k + batch).map(async (p) => { const ok = await step(p, name, () => fn(p)); if (!ok && name === "register") p.alive = false; }));
}

const browser = await chromium.launch();
const people = [];
try {
  for (let i = 0; i < N; i++) { const p = await person(browser, i); p.alive = true; people.push(p); }
  await phase(people, "register", register, undefined, 3);   // the PIN's hash is heavy: three at a time
  await phase(people, "place", place);
  if (ONLY.has("move")) await phase(people, "move", (p) => moveDevice(p, browser), (p) => p.i === 0);
  await phase(people, "say", sayPhrase);
  await phase(people, "feed-seen", seen);
  await phase(people, "feed-search", feedSearch);
  await phase(people, "like", like);
  if (process.env.MATCH_SHOTS === "1") {
    await step(people[0], "match-shots", () => matchShots(people[0], people[1]));
    const bad = journal.filter((r) => !r.ok).length;
    await browser.close();
    process.exit(bad ? 1 : 0);
  }
  await phase(people, "talk", talk);
  await phase(people, "talk-again", talk);   // a like that came back after the first round
  for (let r = 1; r <= 6; r++) await phase(people, `converse-${r}`, (p) => converse(p, r));
  await phase(people, "converse-read", (p) => converse(p, "read"));   // the last round's lines, read
  // newdesign4 122 chat-keys: after the talk, one asks for new keys (chat-menu.tsx rekey-ask), the other sees the request
  await phase(people, "rekey-ask", (p) => rekeyAsk(p), (p) => p.i === 0);
  await phase(people, "rekey-seen", (p) => rekeySeen(p), (p) => p.i === 1);
  await phase(people, "talk-return", talkReturn);
  if (wanted("games")) await playGames(people);
  await phase(people, "table-flood", tableFlood, (p) => p.i === 9);
  // the feed: notices (DSA art. 16), hide, limits, the model's refusals; block last, it ends chats
  await phase(people, "notice", (p) => notice(p, p.i === 9 ? 8 : 3), (p) => [2, 4, 9].includes(p.i));
  await phase(people, "hide", (p) => hideAndRestore(p, 1), (p) => p.i === 0);
  await phase(people, "phrase-flood", phraseFlood, (p) => p.i === 5);
  await phase(people, "phrase-long", phraseTooLong, (p) => p.i === 6);
  await phase(people, "refusals", refusals, (p) => p.i === 7);
  await phase(people, "edit-me", editMe, (p) => p.i === 4);
  await phase(people, "me-tour-routes", meRoutes, (p) => p.i === 0);
  if (ONLY.size === 0 || ONLY.has("cabinet")) await venuePath(browser, people).catch((e) => vstep("venue path", false, String(e).split("\n")[0].slice(0, 200)));
  await phase(people, "block", (p) => blockAndLift(p, 0), (p) => p.i === 1);
  await phase(people, "me-tour", tour);
} finally {
  for (const p of people) await p.ctx.close().catch(() => {});
  await browser.close();
}

// The summary: steps, slow answers, errors, steps with no motion, and who saw whom.
const bad = journal.filter((r) => !r.ok);
const slow = journal.filter((r) => r.ms > 1000 && r.step !== "register");
const still = journal.filter((r) => r.ok && r.anim.length === 0);
// Who saw whom: a phrase is due exactly when the two may meet (same town, each in the other's age band).
const leaks = [], misses = [];
const byName = (t) => NAMES.indexOf(t.slice(RUN.length + 1).split(":")[0]);
for (const p of people) {
  const got = new Set((p.seen ?? []).filter((t) => t.startsWith(RUN)).map(byName));
  for (const q of people) {
    if (q === p || !q.phrase) continue;
    const due = mayMeet(p.i, q.i);
    if (got.has(q.i) && !due) leaks.push(`${NAMES[p.i]} (${AGES[p.i]}, ${TOWNS[p.i][1]}) saw ${NAMES[q.i]} (${AGES[q.i]}, ${TOWNS[q.i][1]})`);
    if (!got.has(q.i) && due) misses.push(`${NAMES[p.i]} (${AGES[p.i]}) did not see ${NAMES[q.i]} (${AGES[q.i]}), same town, in band`);
  }
}
// Chats, counted from the other side: a line A sent in chat X counts when B, the other one in X, read it.
const chats = [];
for (const id of new Set(people.flatMap((p) => Object.keys(p.said).concat(Object.keys(p.heard))))) {
  const two = people.filter((p) => p.said[id] || p.heard[id]);
  const [a, b] = two;
  const got = (x, y) => (x?.said[id] ?? []).filter((t) => y?.heard[id]?.has(t)).length;
  chats.push({ id, who: two.map((p) => NAMES[p.i]).join("–"), ab: `${got(a, b)}/${a?.said[id]?.length ?? 0}`, ba: `${got(b, a)}/${b?.said[id]?.length ?? 0}`,
    ok: two.length === 2 && got(a, b) >= 3 && got(b, a) >= 3 });
}
// «no real chat» counts only when the talk block ran
const silent = !wanted("talk") ? [] : people.filter((p) => !chats.some((c) => c.ok && c.who.split("–").includes(NAMES[p.i])));
const limits = people.flatMap((p) => p.limits.map((l) => ({ who: NAMES[p.i], ...l })));
const sum = [
  `crowd run ${RUN}: ${journal.length - bad.length} of ${journal.length} steps ok; ${people.length} people; SLOW=${SLOW ? 1 : 0}`,
  `failed: ${bad.length}`, ...bad.map((r) => `  ${r.who} ${r.step}: ${r.note} (${r.shot})`),
  `slow (> 1 s, not counting register): ${slow.length}`, ...slow.map((r) => `  ${r.who} ${r.step}: ${r.ms} ms`),
  `node errors: ${journal.reduce((a, r) => a + r.node.length, 0)}`, ...journal.filter((r) => r.node.length).map((r) => `  ${r.who} ${r.step}: ${r.node.join(", ")}`),
  `reloads (a tab reached by opening the app again): ${journal.filter((r) => r.reloads?.length).length} steps`, ...journal.filter((r) => r.reloads?.length).map((r) => `  ${r.who} ${r.step}: ${r.reloads.join(", ")}`),
  `console errors: ${journal.reduce((a, r) => a + r.console.length, 0)}`, ...journal.filter((r) => r.console.length).map((r) => `  ${r.who} ${r.step}: ${r.console.slice(0, 2).join(" | ")}`),
  `steps with no animation in 900 ms: ${still.length}`, ...still.map((r) => `  ${r.who} ${r.step} on ${r.screen}`),
  `who saw whom: ${leaks.length ? `LEAK ${leaks.length}` : "nobody saw anyone outside town and band"}; due but not seen: ${misses.length}`, ...leaks.map((l) => `  LEAK ${l}`), ...misses.map((l) => `  miss ${l}`),
  ...people.map((p) => `  ${NAMES[p.i]} (${AGES[p.i]}, ${TOWNS[p.i][1]}): ${(p.seen ?? []).filter((t) => t.startsWith(RUN)).length} crowd phrases seen, liked ${p.liked}`),
  `chats with 3+ lines read each way: ${chats.filter((c) => c.ok).length} of ${chats.length}`, ...chats.flatMap((c) => [`  ${c.ok ? "ok " : "BAD"} ${c.who}: read ${c.ab} one way, ${c.ba} the other`, ...(c.ok ? [] : people.filter((p) => p.said[c.id]).flatMap((p) => people.filter((q) => q !== p && (q.said[c.id] || q.heard[c.id])).flatMap((q) => p.said[c.id].filter((t) => !q.heard[c.id]?.has(t)).map((t) => `      ${NAMES[p.i]} said, ${NAMES[q.i]} never saw: ${t.slice(0, 70)}`)))) ]),
  `tabs locked by the idle PIN and opened again: ${people.reduce((a, p) => a + (p.locks ?? 0), 0)}`,
  `people with no real chat: ${silent.length}`, ...silent.map((p) => `  ${NAMES[p.i]} (${AGES[p.i]}, ${TOWNS[p.i][1]})`),
  `games with a move from every player: ${games.filter((g) => g.players.every((i) => g.moves[i] > 0)).length} of ${games.length} (of 12 in GAMES)`,
  ...games.map((g) => `  ${g.players.every((i) => g.moves[i] > 0) ? "ok " : "BAD"} ${g.game} (${g.players.map((i) => `${NAMES[i]} ${g.moves[i] ?? 0}`).join(", ")} moves; ${g.lines} lines)${g.refused.length ? ` refused: ${[...new Set(g.refused)].join(", ")}` : ""}${g.id ? "" : " — no table"}${g.notes.length ? `; ${[...new Set(g.notes)].join("; ")}` : ""}`),
  `venue path: ${venue.filter((v) => v.ok).length} of ${venue.length} steps`, ...venue.map((v) => `  ${v.ok ? "ok " : "BAD"} ${v.key}: ${v.note}`),
  `limits reached: ${limits.filter((l) => l.hit).length} of ${limits.length}`, ...limits.map((l) => `  ${l.hit ? "hit" : "NOT"} ${l.limit} (${l.who}): ${l.note}`),
];
writeFileSync(`${OUT}/summary.txt`, sum.join("\n") + "\n");
console.log(sum.join("\n"));
process.exitCode = bad.length || leaks.length || silent.length || chats.some((c) => !c.ok) || limits.some((l) => !l.hit) || games.some((g) => !g.players.every((i) => g.moves[i] > 0)) || venue.some((v) => !v.ok) ? 1 : 0;
