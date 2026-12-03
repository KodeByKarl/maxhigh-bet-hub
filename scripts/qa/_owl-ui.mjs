// Read-only UI fixture for Midnight Owl: real components/assets, mocked account + RPCs. Any wager/buy RPC throws and is counted.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { build } from "esbuild";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const root = process.cwd();
const out = path.join(root, "output", "owl-ui");
const require = createRequire(path.join(process.env.PW_MODULE_DIR, "package.json"));
const { chromium } = require("playwright");
const auth = `export const useAuth = () => ({user:{id:'ui-fixture',balance:15491},setBalanceLocal:()=>{},refreshJackpot:()=>{}});`;
const api = `window.wagerCalls=0;const deny=async()=>{window.wagerCalls++;throw new Error('read-only fixture: wager blocked');};
export const getMidnightOwlSessionFn=async()=>({sessionId:null,freeSpinsLeft:0});
export const midnightOwlSpinFn=deny,midnightOwlFreeSpinFn=deny,midnightOwlBuyFeatureFn=deny;`;
const config = `export const getMidnightOwlEngineConfigFn=async()=>{throw new Error('fixture: use defaults');};`;
fs.writeFileSync(path.join(out, "owl-ui.html"),
  '<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/owl-fixture.css"><link rel="stylesheet" href="/owl-utilities.css"></head><body><div id="root"></div><script src="/owl-fixture.js"></script></body></html>');
const result = await build({
  stdin: {
    contents: `import React from 'react';import{createRoot}from'react-dom/client';import{GameView}from'./src/games/midnight-owl/GameView';
document.body.style.margin='0';document.body.style.background='#000';document.getElementById('root').style.cssText='height:100dvh;width:100%;';createRoot(document.getElementById('root')).render(<GameView/>);`,
    resolveDir: root, loader: "tsx",
  },
  bundle: true, outfile: path.join(out, "owl-fixture.js"), jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl" },
  plugins: [{ name: "fixture", setup(b) {
    b.onResolve({ filter: /^@\/lib\/auth$|^@\/functions\/(api|superadmin)$/ }, (a) => ({ path: a.path, namespace: "mock" }));
    b.onLoad({ filter: /.*/, namespace: "mock" }, (a) => ({ resolveDir: root, loader: "js",
      contents: a.path === "@/lib/auth" ? auth : a.path.endsWith("/api") ? api : config }));
  } }],
});
const compiler = await compile(fs.readFileSync("src/styles.css", "utf8"), { base: path.join(root, "src"), onDependency: () => {} });
const scanner = new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*.{ts,tsx}", negated: false }] });
fs.writeFileSync(path.join(out, "owl-utilities.css"), compiler.build(scanner.scan()));
const server = createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = rel.startsWith("/images/") || rel.startsWith("/sounds/") ? path.join(root, "public", rel) : path.join(out, rel === "/" ? "owl-ui.html" : rel);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(file);
  res.setHeader("Content-Type", { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png", ".webp": "image/webp" }[ext] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(18791, "127.0.0.1", r));
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_EXE });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const shots = (process.argv[2] || "390x844").split(",");
await page.goto("http://127.0.0.1:18791/owl-ui.html");
await page.waitForSelector("[data-owl-board] .owl-cell");
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
for (const s of shots) {
  const [width, height] = s.split("x").map(Number);
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(250);
  const m = await page.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), b: +b.bottom.toFixed(1), r: +b.right.toFixed(1) }; };
    const cells = [...document.querySelectorAll("[data-owl-board] .owl-cell")];
    const board = document.querySelector("[data-owl-board]"), con = document.querySelector("[data-owl-console]");
    const eclipse = document.querySelector(".owl-eclipse");
    const imgs = cells.map((c) => r(c.querySelector("img")));
    return { cells: cells.length, cell0: r(cells[0]), board: r(board), console: r(con), spin: r(eclipse),
      imgW: imgs.map((i) => i.w).slice(0, 5), hScroll: document.documentElement.scrollWidth > innerWidth, vScroll: document.documentElement.scrollHeight > innerHeight,
      boardCentered: Math.abs(r(board).x + r(board).w / 2 - innerWidth / 2) < 1.5, wagers: window.wagerCalls };
  });
  console.log(s, JSON.stringify(m));
  await page.screenshot({ path: path.join(out, `owl-${s}.png`) });
}
if (process.argv[3] === "menu") {
  await page.click(".owl-util__toggle"); await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(out, "owl-menu.png") });
}
console.log("pageerrors:", JSON.stringify(errors));
await browser.close(); server.close();
