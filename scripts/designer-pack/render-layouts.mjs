// Render cut layouts WITH animation (owner 20.11.2026 «снимать с анимацией»): real clock, shot after WAIT ms.
// Run in mcr.microsoft.com/playwright:v1.55.0-noble, no network: node /r.mjs /l /o [WAIT=2000] [JOBS=1]
// Chrome DevTools protocol over Node's built-in WebSocket; no npm packages.
import { spawn } from "node:child_process";
import { readdirSync, writeFileSync, existsSync, globSync, statSync } from "node:fs";

const [src, out, waitArg, jobsArg] = process.argv.slice(2);
const WAIT = Number(waitArg || 2000), JOBS = Number(jobsArg || 1);
if (JOBS !== 1) { console.error("render-layouts: JOBS must be 1 (a background tab freezes CSS animations); shard with more processes instead"); process.exit(2); }
const SIZE = { 390: [390, 844], 820: [856, 1216], 1440: [1560, 958] };
const chromePath = globSync("/ms-playwright/chromium-*/chrome-linux/chrome")[0];
const chrome = spawn(chromePath, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
  "--remote-debugging-port=9222", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let version;
for (let i = 0; i < 50 && !version; i++) {
  try { version = await (await fetch("http://127.0.0.1:9222/json/version")).json(); } catch { await sleep(200); }
}
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let seq = 0; const pending = new Map(); const loads = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Page.loadEventFired" && loads.has(m.sessionId)) loads.get(m.sessionId)();
});
const send = (method, params = {}, sessionId) => new Promise((r) => {
  const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params, sessionId }));
});

let fails = 0; // a failed or timed-out render must turn the run red (lens r3 code 7)
async function shoot(name) {
  const base = name.replace(/\.html$/, ""), target = `${out}/${base}.png`;
  if (existsSync(target) && statSync(target).mtimeMs >= statSync(`${src}/${name}`).mtimeMs) return;
  const [w, h] = SIZE[base.split("-").pop()];
  const created = await send("Target.createTarget", { url: "about:blank" });
  if (!created.result) throw new Error("createTarget " + JSON.stringify(created.error));
  const { targetId } = created.result;
  const { result: { sessionId } } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send("Page.enable", {}, sessionId);
  const loaded = new Promise((r) => loads.set(sessionId, r));
  await send("Page.navigate", { url: `file://${src}/${name}` }, sessionId);
  const ok = await Promise.race([loaded.then(() => true), sleep(15000).then(() => false)]);
  if (!ok) { fails++; console.log("FAIL load timeout", name); }
  await send("Runtime.evaluate", { expression: "document.fonts.ready.then(()=>1)", awaitPromise: true }, sessionId);
  await sleep(WAIT);
  const shot = await send("Page.captureScreenshot", { format: "png" }, sessionId);
  if (shot.result) writeFileSync(target, Buffer.from(shot.result.data, "base64"));
  else { fails++; console.log("FAIL", name, JSON.stringify(shot.error)); }
  await send("Target.closeTarget", { targetId });
  loads.delete(sessionId);
}

// JOBS must stay 1: a background tab does not run CSS animations (072 at 1440: 11.3 with 2 tabs, 2.4 with 1).
// Parallel runs go as shards, one container and one chrome each: 6th arg "k/n".
const [k, n] = (process.argv[6] || "0/1").split("/").map(Number);
const files = readdirSync(src).filter((f) => f.endsWith(".html")).sort().filter((_, i) => i % n === k);
let next = 0;
await Promise.all(Array.from({ length: JOBS }, async () => { while (next < files.length) await shoot(files[next++]); }));
// count only this shard's files; a PNG kept from an earlier run counts only when its layout is older (lens r3 code 8)
const done = files.filter((f) => { const t = `${out}/${f.replace(/\.html$/, "")}.png`; return existsSync(t) && statSync(t).mtimeMs >= statSync(`${src}/${f}`).mtimeMs; }).length;
console.log("shot", done, "of", files.length, "fails", fails);
chrome.kill(); process.exit(fails || done !== files.length ? 1 : 0);
