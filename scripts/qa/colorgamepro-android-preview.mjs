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
const out = path.join(root, "output/colorgamepro-mobile");
fs.mkdirSync(out, { recursive: true });
const auth = `import {useSyncExternalStore} from 'react';
const listeners=new Set();let balance=25000;
export const useAuth=()=>{const value=useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn)},()=>balance);return {user:{id:'local-ui-fixture',balance:value},setBalanceLocal:v=>{balance=v;listeners.forEach(fn=>fn())},refreshJackpot:async()=>{}}};`;
const rpc = `import {DEFAULT_COLOR_GAME_PRO_CONFIG} from '@/lib/color-game-pro-config';
let wallet=25000;window.__cgpQA={calls:[],win:'red'};
export const getColorGameProEngineConfigFn=async()=>DEFAULT_COLOR_GAME_PRO_CONFIG;
export const colorGameProDealFn=async({data})=>{window.__cgpQA.calls.push(data);await new Promise(r=>setTimeout(r,120));
const total=Object.values(data.bets).reduce((a,b)=>a+b,0);wallet-=total;const w=window.__cgpQA.win;const mult=DEFAULT_COLOR_GAME_PRO_CONFIG.spots.find(s=>s.id===w).payoutMult;const credit=(data.bets[w]||0)*mult;wallet+=credit;
return {balance:wallet,script:{winningColor:w,bets:data.bets,spotWins:{},immediateCredit:credit,totalWager:total}};};`;
const entry = `import React,{useState} from 'react';import{createRoot}from'react-dom/client';import{X}from'lucide-react';import{Toaster}from'sonner';import{GameView}from'./src/games/color-game-pro/GameView';
function Fixture(){const[open,setOpen]=useState(true);return <>{open&&<div data-game-modal="color-game-pro" role="dialog" aria-label="Color Game" className="fixed inset-0 flex flex-col overflow-hidden"><div className="absolute right-[calc(env(safe-area-inset-right)+0.75rem)] top-[calc(env(safe-area-inset-top)+0.75rem)] z-[10001]"><button aria-label="Close game" onClick={()=>setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/50 text-white"><X size={20}/></button></div><div style={{height:'100%',minHeight:0}}><GameView gameId="color-game-pro" gameName="Color Game Pro"/></div></div>}<Toaster/></>};createRoot(document.getElementById('root')).render(<Fixture/>);`;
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
        b.onResolve({ filter: /^@\/lib\/auth$|^@\/functions\/color-game-pro$/ }, (a) => ({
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
await new Promise((r) => server.listen(18105, "127.0.0.1", r));
const browser = await chromium.launch({ headless: true });
const phase = process.argv[2] ?? "preview";
const devices = [
  ["pixel7-412x915", 412, 915],
  ["galaxy-s-360x800", 360, 800],
  ["compact-360x640", 360, 640],
  ["landscape-915x412", 915, 412],
];
for (const [name, width, height] of devices) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: "block" });
  const page = await context.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto("http://127.0.0.1:18105/");
  await page.waitForSelector(".pro-root");
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, `${phase}-${name}.png`) });
  const m = await page.evaluate(() => {
    const r = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
    const q = (s) => { const e = document.querySelector(s); return e ? r(e) : null; };
    const small = [...document.querySelectorAll(".pro-root button")].map((e) => ({ t: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 14), ...r(e) })).filter((b) => b.w < 44 || b.h < 44);
    return { vw: innerWidth, wheel: q(".pro-ring"), panel: q("[data-native-controls]"), overflowX: document.documentElement.scrollWidth > innerWidth, small };
  });
  if (name === "galaxy-s-360x800") {
    const bal = () => page.locator(".pro-balance strong").innerText();
    await page.getByRole("button", { name: "Chip 5", exact: true }).tap();
    await page.getByRole("button", { name: "Chip 5", exact: true }).tap();
    await page.getByRole("button", { name: /^SPIN$/ }).last().tap();
    await page.getByText(/WIN! RED/).waitFor({ timeout: 15000 }).catch(() => console.log("no win banner"));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${phase}-win-${name}.png`) });
    console.log("round:", await bal(), "calls:", await page.evaluate(() => JSON.stringify(window.__cgpQA.calls)));
  }
  console.log(name, JSON.stringify(m), errs.length ? "ERRORS " + errs.join("|") : "");
  await context.close();
}
await browser.close();
server.close();
