// Realms UI/UX QA harness (local, deterministic). RPCs are replaced in the bundle: no wallet, database or network writes.
//   node scripts/qa/realms-ui.mjs --phase before|after [--games a,b,c | --batch 1..4 | --all] [--no-func] [--only-vp 360x800]
// Screenshots: output/realms-overhaul/<phase>/<game>/<WxH>.png   Results: output/realms-overhaul/<phase>-results.json
import fs from "node:fs";
import path from "node:path";
import { createServer } from "node:http";
import { build } from "esbuild";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { chromium } from "../../output/production-browser-tools/node_modules/playwright/index.mjs";

export const GAMES = [
  "frostbound-fjord", "gearspring-gala", "glacier-glyphs", "hexbound-library", "hummingbird-haven", "longship-raiders", "magma-anvil",
  "monarch-meadow", "monsoon-grove", "moonwell-mysteries", "nebula-nomads", "northwind-narwhal", "obsidian-oracle", "orchid-oasis",
  "persian-peacock", "polar-prism", "potion-parlor", "rocket-rendezvous", "salamander-sun", "saturn-rings", "shogun-sakura",
  "snowglobe-sorcery", "stag-spirit-glade", "steamforge-express", "tarot-twilight", "tesla-tower", "thunderbird-totem", "tortoise-treasury",
];
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const val = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const phase = val("phase") ?? "after";
let games = GAMES;
if (val("games")) games = val("games").split(",");
else if (val("batch")) { const b = +val("batch") - 1; games = GAMES.slice(b * 7, b * 7 + 7); }
const VIEWPORTS = [[360, 800], [390, 844], [412, 915], [768, 1024], [1366, 768], [844, 390], [568, 320]].filter(([w, h]) => !val("only-vp") || val("only-vp") === `${w}x${h}`);
const PORT = 18200;

const root = process.cwd();
const work = path.join(root, "output/realms-overhaul");
const bundleDir = path.join(work, "_bundle");
fs.mkdirSync(bundleDir, { recursive: true });

const auth = `import {useSyncExternalStore} from 'react';
const listeners=new Set();let balance=25000;
export const useAuth=()=>{const value=useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn)},()=>balance);return {user:{id:'local-ui-fixture',balance:value},setBalanceLocal:v=>{balance=v;listeners.forEach(fn=>fn())},refreshJackpot:async()=>{}}};`;
const rpc = `import {realmsDefaultConfig,findRealmsGame,realmsBuyPricePerSpin} from '@/lib/realms';
import {initialBoard} from '@/components/maxhigh/realms/engine/gridState';
import {createEngineCtx} from '@/components/maxhigh/realms/engine/types';
const id=new URLSearchParams(location.search).get('game'), cfg=realmsDefaultConfig(id),def=findRealmsGame(id);
let wallet=25000, sequence=0, active=0;
const empty=()=>({sessionId:null,freeSpinsLeft:0,fsSessionWin:0,fsSpinsPlayed:0,inFree:false,bet:5,ante:false});let session=empty();
window.__rQA={calls:[],maxConcurrent:0,win:0,session:()=>session};
const q=window.__rQA;
export const getRealmsEngineConfigFn=async()=>cfg;
export const getRealmsSessionFn=async()=>({...session});
async function perform(kind,data){q.calls.push({kind,data});active++;q.maxConcurrent=Math.max(q.maxConcurrent,active);await new Promise(r=>setTimeout(r,150));active--;
if(kind==='buy'){wallet-=data.bet*realmsBuyPricePerSpin(id,cfg,data.quantity)*data.quantity;session={...empty(),sessionId:'local-fixture-feature',freeSpinsLeft:data.quantity,inFree:true,bet:data.bet};return {balance:wallet,session:{...session}};}
const free=kind==='free',win=q.win;if(!free)wallet-=data.bet;
if(free){session={...session,freeSpinsLeft:Math.max(0,session.freeSpinsLeft-1),fsSpinsPlayed:session.fsSpinsPlayed+1,fsSessionWin:session.fsSessionWin+win};session.inFree=session.freeSpinsLeft>0;if(!session.inFree)session.sessionId=null;}else wallet+=win;
const script={initialBoard:initialBoard(createEngineCtx(cfg,def.board,()=>((++sequence*0.61803398875)%1))),steps:[],totalWin:win,rawWin:win,displayMult:1,scatters:0,scatterPay:0,freeSpinsAwarded:0,retriggerSpins:0,isFreeSpins:free,bombAccumulator:0};
return {script,balance:wallet,session:{...session},fsPayout:free&&!session.inFree?{amount:session.fsSessionWin,baseEarn:session.fsSessionWin,multiplier:1,spinsPlayed:session.fsSpinsPlayed}:null};}
export const realmsSpinFn=({data})=>perform('spin',data);
export const realmsFreeSpinFn=({data})=>perform('free',data);
export const realmsBuyFeatureFn=({data})=>perform('buy',data);`;
const importLines = GAMES.map((g, i) => `import {GameView as V${i}} from './src/games/${g}/GameView';`).join("");
const viewMap = GAMES.map((g, i) => `'${g}':V${i}`).join(",");
const entry = `import React,{useState} from 'react';import{createRoot}from'react-dom/client';import{X}from'lucide-react';import{Toaster}from'sonner';${importLines}
const VIEWS={${viewMap}};const id=new URLSearchParams(location.search).get('game');const V=VIEWS[id];
function Fixture(){const[open,setOpen]=useState(true);return <><button id="reopen" onClick={()=>setOpen(true)}>Open</button>{open&&<div data-game-modal={id} role="dialog" aria-label="Game" className="fixed inset-0 flex flex-col overflow-hidden"><div className="absolute right-[calc(env(safe-area-inset-right)+0.75rem)] top-[calc(env(safe-area-inset-top)+0.75rem)] z-[10001] sm:right-[calc(env(safe-area-inset-right)+1.25rem)] sm:top-[calc(env(safe-area-inset-top)+1.25rem)]"><button aria-label="Close game" onClick={()=>setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/50 text-white"><X size={20}/></button></div><div style={{height:'100%',minHeight:0}}><V/></div></div>}<Toaster/></>};createRoot(document.getElementById('root')).render(<Fixture/>);`;

console.log("building bundle…");
await build({
  stdin: { contents: entry, resolveDir: root, loader: "tsx" },
  bundle: true,
  outfile: path.join(bundleDir, "fixture.js"),
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' },
  logLevel: "error",
  plugins: [{
    name: "local-only-rpc",
    setup(b) {
      b.onResolve({ filter: /^@\/lib\/auth$|^@\/functions\/realms$/ }, (a) => ({ path: a.path, namespace: "fixture" }));
      b.onLoad({ filter: /.*/, namespace: "fixture" }, (a) => ({ contents: a.path.endsWith("/auth") ? auth : rpc, resolveDir: root, loader: "js" }));
    },
  }],
});
const compiler = await compile(fs.readFileSync("src/styles.css", "utf8"), { base: path.join(root, "src"), onDependency: () => {} });
const scanner = new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*.{ts,tsx}", negated: false }] });
fs.writeFileSync(path.join(bundleDir, "utilities.css"), compiler.build([...scanner.scan(), ...entry.matchAll(/className="([^"]+)"/g)].flatMap((v) => (typeof v === "string" ? [v] : v[1].split(" ")))));
fs.writeFileSync(path.join(bundleDir, "index.html"), '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><link rel="stylesheet" href="/utilities.css"><style>html,body,#root{margin:0;width:100%;height:100%;background:#100907}body{font-family:Arial,sans-serif}#reopen{padding:20px;color:white}button{cursor:pointer}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>');
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://local").pathname);
  const file = pathname.startsWith("/images/") || pathname.startsWith("/sounds/") ? path.join(root, "public", pathname) : path.join(bundleDir, pathname === "/" ? "index.html" : pathname);
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.setHeader("Content-Type", { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".wav": "audio/wav" }[path.extname(file)] ?? "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const base = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({ headless: true });
const resultsFile = path.join(work, `${phase}-results.json`);
const results = fs.existsSync(resultsFile) ? JSON.parse(fs.readFileSync(resultsFile, "utf8")) : {};

async function newPage(width, height, game) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 900, isMobile: width < 900, deviceScaleFactor: 1, serviceWorkers: "block" });
  await context.route("**/*", (route) => {
    if (!route.request().url().startsWith(base) || !["GET", "HEAD"].includes(route.request().method())) return route.abort();
    return route.continue();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}?game=${game}`);
  await page.waitForSelector(".realms-reel-grid img", { timeout: 20000 });
  await page.waitForTimeout(450);
  return { context, page, errors };
}

function geometry(page) {
  return page.evaluate(() => {
    const rect = (e) => { const b = e.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
    const box = (s) => { const e = document.querySelector(s); return e ? rect(e) : null; };
    const buttons = [...document.querySelectorAll('[data-slot-deck] button,[data-realms-game]>button,button[aria-label="Close game"]')].filter((e) => getComputedStyle(e).visibility !== "hidden").map((e) => ({ label: e.getAttribute("aria-label") ?? e.textContent.trim().slice(0, 24), box: rect(e) }));
    const overlaps = [];
    for (let i = 0; i < buttons.length; i++) for (let j = i + 1; j < buttons.length; j++) {
      const a = buttons[i], b = buttons[j];
      if (Math.min(a.box.right, b.box.right) - Math.max(a.box.x, b.box.x) > 1 && Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.y, b.box.y) > 1) overlaps.push([a.label, b.label]);
    }
    return { board: box(".realms-reel-grid"), deck: box("[data-slot-deck]"), scrollX: document.documentElement.scrollWidth > innerWidth, buttons, overlaps, brokenImages: [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src) };
  });
}
function layoutIssues(g, width, height) {
  const issues = [];
  if (!g.board) issues.push("no board");
  if (!g.deck) issues.push("no deck");
  if (g.scrollX) issues.push("horizontal scroll");
  if (g.brokenImages.length) issues.push(`broken images: ${g.brokenImages.length}`);
  if (g.overlaps.length) issues.push(`button overlap: ${g.overlaps.map((o) => o.join("×")).join("; ")}`);
  for (const [n, b] of [["board", g.board], ["deck", g.deck], ...g.buttons.map((x) => [x.label, x.box])]) {
    if (b && (b.x < -1 || b.y < -1 || b.right > width + 1 || b.bottom > height + 1)) issues.push(`out of bounds: ${n} ${JSON.stringify(b)}`);
  }
  for (const b of g.buttons) if (b.box.w < 43 || b.box.h < 43) issues.push(`small target: ${b.label} ${b.box.w}x${b.box.h}`);
  if (g.board && g.deck && !(g.board.right <= g.deck.x + 1 || g.board.bottom <= g.deck.y + 1 || g.deck.right <= g.board.x + 1 || g.deck.bottom <= g.board.y + 1)) issues.push("board/deck overlap");
  return issues;
}

async function functional(game) {
  const checks = [];
  const run = async (name, fn) => { try { await fn(); checks.push({ name, ok: true }); } catch (e) { checks.push({ name, ok: false, error: String(e.message).split("\n")[0].slice(0, 160) }); } };
  const { context, page, errors } = await newPage(390, 844, game);
  const calls = (k) => page.evaluate((k) => window.__rQA.calls.filter((c) => c.kind === k).length, k);
  const spinBtn = () => page.getByRole("button", { name: "Spin", exact: true });
  const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: ${a} !== ${b}`); };
  try {
    await run("manual spin + no duplicate wager", async () => {
      await spinBtn().waitFor({ state: "visible", timeout: 8000 });
      await page.evaluate(() => { window.__rQA.win = 10; const b = [...document.querySelectorAll("[data-slot-deck] button")].find((x) => x.getAttribute("aria-label") === "Spin"); b.click(); b.click(); });
      await page.waitForFunction(() => window.__rQA.calls.filter((c) => c.kind === "spin").length === 1 && document.querySelector("[data-slot-deck]").dataset.busy === "false", null, { timeout: 20000 });
      eq(await page.evaluate(() => window.__rQA.maxConcurrent), 1, "concurrent wagers");
      eq(await calls("spin"), 1, "spin calls");
      await page.waitForTimeout(1800);
      await page.evaluate(() => (window.__rQA.win = 0));
    });
    await run("turbo toggle", async () => {
      await page.getByRole("button", { name: "Game settings", exact: true }).tap();
      await page.getByRole("button", { name: "Turbo Fast Mode", exact: true }).tap();
      eq(await page.getByRole("button", { name: "Game settings", exact: true }).getAttribute("data-turbo"), "on", "turbo state");
    });
    await run("bet selector", async () => {
      const bet = () => page.locator("[data-slot-deck] .rp-bet strong").innerText();
      const original = await bet();
      await page.getByRole("button", { name: "Select Bet Amount", exact: true }).tap();
      const card = page.locator("div:has(> h3):has(> .grid.grid-cols-4)");
      await card.waitFor({ timeout: 5000 });
      const tiles = card.locator(".grid button");
      const n = await tiles.count();
      let picked = false;
      for (let i = 0; i < n && !picked; i++) { await tiles.nth(i).tap(); await page.waitForTimeout(200); if ((await bet()) !== original) picked = true; else if (!(await card.isVisible())) { await page.getByRole("button", { name: "Select Bet Amount", exact: true }).tap(); await card.waitFor(); } }
      if (!picked) throw new Error("bet value did not change");
      await page.getByRole("button", { name: "Select Bet Amount", exact: true }).tap();
      await card.waitFor();
      await tiles.nth(0).tap();
    });
    await run("auto start + stop", async () => {
      await page.getByRole("button", { name: "Auto Spin Settings", exact: true }).tap();
      const dialog = page.getByRole("dialog", { name: "Auto Spin Configuration" });
      await dialog.waitFor({ timeout: 5000 });
      await dialog.getByRole("button", { name: "10", exact: true }).click();
      await dialog.getByRole("button", { name: "Start", exact: true }).click();
      await page.waitForFunction(() => window.__rQA.calls.filter((c) => c.kind === "spin").length >= 3, null, { timeout: 30000 });
      await page.getByRole("button", { name: "Stop Game", exact: true }).tap();
      await page.waitForTimeout(1800);
      const n1 = await calls("spin");
      await page.waitForTimeout(700);
      eq(await calls("spin"), n1, "spins after stop");
      eq(await page.evaluate(() => window.__rQA.maxConcurrent), 1, "concurrent wagers during auto");
      await page.getByRole("button", { name: "Auto Spin Settings", exact: true }).waitFor({ timeout: 5000 });
    });
    const hasBonus = await page.locator(".rp-bonus:not([disabled])").count();
    if (hasBonus) {
      await run("buy bonus cancel + single purchase", async () => {
        await page.locator(".rp-bonus").tap();
        const dialog = page.getByRole("dialog", { name: "Buy Bonus", exact: true });
        await dialog.waitFor({ timeout: 5000 });
        await dialog.getByRole("button", { name: "Close", exact: true }).click();
        eq(await calls("buy"), 0, "buy calls after cancel");
        await page.locator(".rp-bonus").tap();
        await dialog.waitFor({ timeout: 5000 });
        await page.evaluate(() => { const b = document.querySelector(".bb-confirm"); b.click(); b.click(); });
        await page.waitForFunction(() => window.__rQA.calls.filter((c) => c.kind === "buy").length >= 1, null, { timeout: 10000 });
        eq(await calls("buy"), 1, "buy calls");
        await page.waitForFunction(() => window.__rQA.calls.some((c) => c.kind === "free"), null, { timeout: 20000 });
      });
    } else checks.push({ name: "buy bonus", ok: true, note: "not supported / disabled" });
  } finally {
    if (errors.length) checks.push({ name: "page errors", ok: false, error: errors[0].slice(0, 160) });
    await context.close();
  }
  return checks;
}

try {
  for (const game of games) {
    const rec = { phase, viewports: {}, func: [] };
    for (const [w, h] of VIEWPORTS) {
      const { context, page, errors } = await newPage(w, h, game);
      const dir = path.join(work, phase, game);
      fs.mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, `${w}x${h}.png`) });
      const g = await geometry(page);
      rec.viewports[`${w}x${h}`] = { issues: layoutIssues(g, w, h), board: g.board && { w: g.board.w, h: g.board.h }, deck: g.deck && { w: g.deck.w, h: g.deck.h }, errors };
      await context.close();
    }
    if (phase !== "before" && !flag("no-func")) rec.func = await functional(game);
    results[game] = rec;
    const vbad = Object.entries(rec.viewports).filter(([, v]) => v.issues.length || v.errors.length);
    const fbad = rec.func.filter((c) => !c.ok);
    console.log(`${vbad.length || fbad.length ? "FAIL" : "ok  "} ${game}${vbad.length ? "  layout: " + vbad.map(([k, v]) => `${k} [${[...v.issues, ...v.errors].join(" | ")}]`).join(" ; ") : ""}${fbad.length ? "  func: " + fbad.map((c) => `${c.name}: ${c.error}`).join(" ; ") : ""}`);
    fs.writeFileSync(resultsFile, JSON.stringify(results, null, 1));
  }
} finally {
  await browser.close();
  server.close();
}
