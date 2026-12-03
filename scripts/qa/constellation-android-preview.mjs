// Local, deterministic UI fixture. RPCs are replaced in the bundle: no wallet or database writes.
import fs from "node:fs";
import path from "node:path";
import { createServer } from "node:http";
import { build } from "esbuild";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { chromium } from "../../output/production-browser-tools/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";

const root = process.cwd();
const out = path.join(root, "output/constellation-mobile");
fs.mkdirSync(out, { recursive: true });
const auth = `import {useSyncExternalStore} from 'react';
const listeners=new Set();let balance=25000;
export const useAuth=()=>{const value=useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn)},()=>balance);return {user:{id:'local-ui-fixture',balance:value},setBalanceLocal:v=>{balance=v;listeners.forEach(fn=>fn())},refreshJackpot:async()=>{}}};`;
const rpc = `import {realmsDefaultConfig,findRealmsGame,realmsBuyPricePerSpin} from '@/lib/realms';
import {initialBoard} from '@/components/maxhigh/realms/engine/gridState';
import {createEngineCtx} from '@/components/maxhigh/realms/engine/types';
const id='constellation-keep', cfg=realmsDefaultConfig(id),def=findRealmsGame(id);
let wallet=25000, sequence=0, active=0;
const empty=()=>({sessionId:null,freeSpinsLeft:0,fsSessionWin:0,fsSpinsPlayed:0,inFree:false,bet:5,ante:false});let session=empty();
window.__conQA={calls:[],maxConcurrent:0,win:0,session:()=>session};
const q=window.__conQA;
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
const entry = `import React,{useState} from 'react';import{createRoot}from'react-dom/client';import{X}from'lucide-react';import{Toaster}from'sonner';import{GameView}from'./src/games/constellation-keep/GameView';
function Fixture(){const[open,setOpen]=useState(true);return <><button id="reopen" onClick={()=>setOpen(true)}>Open Ashfall</button>{open&&<div data-game-modal="constellation-keep" role="dialog" aria-label="Ashfall Citadel game" className="fixed inset-0 flex flex-col overflow-hidden"><div className="absolute right-[calc(env(safe-area-inset-right)+0.75rem)] top-[calc(env(safe-area-inset-top)+0.75rem)] z-[10001] sm:right-[calc(env(safe-area-inset-right)+1.25rem)] sm:top-[calc(env(safe-area-inset-top)+1.25rem)]"><button aria-label="Close game" onClick={()=>setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/50 text-white"><X size={20}/></button></div><div style={{height:'100%',minHeight:0}}><GameView/></div></div>}<Toaster/></>};createRoot(document.getElementById('root')).render(<Fixture/>);`;
await build({
  stdin: { contents: entry, resolveDir: root, loader: "tsx" },
  bundle: true,
  outfile: path.join(out, "fixture.js"),
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' },
  plugins: [
    {
      name: "local-only-rpc",
      setup(b) {
        b.onResolve({ filter: /^@\/lib\/auth$|^@\/functions\/realms$/ }, (a) => ({
          path: a.path,
          namespace: "fixture",
        }));
        b.onLoad({ filter: /.*/, namespace: "fixture" }, (a) => ({
          contents: a.path.endsWith("/auth") ? auth : rpc,
          resolveDir: root,
          loader: "js",
        }));
      },
    },
  ],
});
const compiler = await compile(fs.readFileSync("src/styles.css", "utf8"), {
  base: path.join(root, "src"),
  onDependency: () => {},
});
const scanner = new Scanner({
  sources: [{ base: path.join(root, "src"), pattern: "**/*.{ts,tsx}", negated: false }],
});
fs.writeFileSync(
  path.join(out, "utilities.css"),
  compiler.build(
    [...scanner.scan(), ...entry.matchAll(/className="([^"]+)"/g)].flatMap((v) =>
      typeof v === "string" ? [v] : v[1].split(" "),
    ),
  ),
);
fs.writeFileSync(
  path.join(out, "index.html"),
  '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"><link rel="stylesheet" href="/utilities.css"><style>html,body,#root{margin:0;width:100%;height:100%;background:#100907}body{font-family:Arial,sans-serif}#reopen{padding:20px;color:white}button{cursor:pointer}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>',
);
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://local").pathname);
  const file =
    pathname.startsWith("/images/") || pathname.startsWith("/sounds/")
      ? path.join(root, "public", pathname)
      : path.join(out, pathname === "/" ? "index.html" : pathname);
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    "Content-Type",
    {
      ".js": "text/javascript",
      ".css": "text/css",
      ".html": "text/html",
      ".webp": "image/webp",
      ".png": "image/png",
      ".svg": "image/svg+xml",
      ".mp3": "audio/mpeg",
      ".wav": "audio/wav",
    }[path.extname(file)] ?? "application/octet-stream",
  );
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(18106, "127.0.0.1", r));
// Dry-run preview: screenshots Ashfall at common Android phone sizes and reports centering/balance.
const browser = await chromium.launch({ headless: true });
const phase = process.argv[2] ?? "preview";
const devices = [
  ["pixel7-412x915", 412, 915],
  ["galaxy-s-360x800", 360, 800],
  ["galaxy-a-384x854", 384, 854],
  ["compact-360x640", 360, 640],
  ["landscape-915x412", 915, 412],
];
for (const [name, width, height] of devices) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:18106/");
  await page.waitForSelector(".realms-reel-grid img");
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `${phase}-${name}.png`) });
  const m = await page.evaluate(() => {
    const r = (s) => {
      const e = document.querySelector(s);
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), cx: Math.round(b.x + b.width / 2) };
    };
    return { vw: innerWidth, board: r(".realms-reel-grid"), deck: r("[data-slot-deck]"), spin: r(".con-spin"), bet: r(".con-bet"), bonus: r(".con-bonus"), auto: r(".con-auto"), overflow: document.documentElement.scrollWidth > innerWidth };
  });
  console.log(name, JSON.stringify(m));
  if (name === "galaxy-s-360x800" || name === "landscape-915x412") {
    await page.evaluate(() => { window.__conQA.win = 120; });
    await page.locator("[data-slot-deck] button").filter({hasText:/spin/i}).first().tap();
    await page.waitForSelector(".con-toast__pill",{timeout:4000}).catch(()=>{});
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(out, `${phase}-toast-${name}.png`) });
    const t = await page.locator(".con-toast__pill").first().boundingBox({timeout:1000}).catch(()=>null);
    console.log("toast", name, JSON.stringify(t));
  }
  await context.close();
}
await browser.close();
server.close();
