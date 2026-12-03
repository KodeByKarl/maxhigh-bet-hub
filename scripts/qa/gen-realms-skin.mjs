// Generates a per-game Realms presentation (console, layout css, GameView, wiring, QA script) from a spec.
// Presentation only. Usage: node scripts/qa/gen-realms-skin.mjs <game-id>
import fs from "node:fs";
import * as lucide from "lucide-react";
const root = process.cwd();
const SHAPES = {
  oct: "polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)",
  hex: "polygon(25% 4%,75% 4%,100% 50%,75% 96%,25% 96%,0 50%)",
  vhex: "polygon(50% 0,96% 26%,96% 74%,50% 100%,4% 74%,4% 26%)",
  shield: "polygon(0 4%,100% 4%,100% 60%,50% 100%,0 60%)",
  gem: "polygon(22% 0,78% 0,100% 36%,50% 100%,0 36%)",
  pent: "polygon(50% 0,100% 38%,82% 100%,18% 100%,0 38%)",
  circle: "circle(50% at 50% 50%)",
  arch: "inset(0 round 50% 50% 16% 16%)",
  flask: "inset(0 round 50% 50% 34% 34%)",
  squircle: "inset(0 round 30%)",
  seal: "inset(0 round 14%)",
};
const FONTS = {
  serif: 'Georgia, "Palatino Linotype", "Times New Roman", serif',
  impact: 'Impact, "Arial Narrow Bold", "Trebuchet MS", sans-serif',
  round: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
  mono: '"Consolas", "Lucida Console", "Courier New", monospace',
  display: '"Copperplate Gothic Bold", "Copperplate", Georgia, serif',
};
const SPECS = JSON.parse(fs.readFileSync(new URL("./realms-skin-specs.json", import.meta.url), "utf8"));
const id = process.argv[2];
const sp = SPECS[id];
if (!sp) throw new Error("no spec for " + id);
const p = sp.p;
const [cols, rows] = sp.board;
const icon = (n) => (lucide[n] ? n : (console.warn("missing icon", n), "Sparkles"));
const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => "#" + a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => {
  const x = hex2(a),
    y = hex2(b);
  return toHex(x.map((v, i) => v * (1 - t) + y[i] * t));
};
const lum = (h) => {
  const [r, g, b] = hex2(h);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
const [A, D, H, K] = sp.pal.map((c) => c.toLowerCase()); // accent, deep, light, ink
const R = (sp.rim ?? H).toLowerCase();
const MAP = {
  f97316: A,
  fff1d6: H,
  d6c7b8: mix(H, "#ffffff", 0.2),
  "0d0504": K,
  fbbf24: R,
  fdba74: mix(A, H, 0.5),
  fff1e6: mix(H, "#ffffff", 0.7),
  ffd9b0: mix(H, "#ffffff", 0.35),
  "2a0d07": mix(K, D, 0.38),
  "140503": mix(K, D, 0.1),
  "240b06": mix(K, D, 0.28),
  b91c1c: D,
  "450a0a": mix(K, D, 0.5),
  "7c2d12": D,
  "9a1d0a": D,
  fff7c2: H,
  "92400e": D,
  "78716c": "#8b8f98",
  "292524": "#23262c",
  fafaf9: "#fafafa",
};
const ABS = (s) =>
  s.replace(/#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?/g, (m, c, a) =>
    MAP[c.toLowerCase()] ? MAP[c.toLowerCase()] + (a ?? "") : m,
  );
const pre = (s) => s.replace(/(^|[^A-Za-z0-9])ma-/g, `$1${p}-`).replace(/magma-anvil/g, id);

// ---- css
const base = fs.readFileSync(`${root}/src/games/magma-anvil/magma-layout.css`, "utf8");
const cut = base.indexOf("/* ---- Forge identity");
if (cut < 0) throw new Error("magma template marker missing");
let css = pre(ABS(base.slice(0, cut)))
  .replace(/\* 1\.4\)/g, `* ${(cols / rows).toFixed(3)})`)
  .replace(/Magma Anvil forge cabinet/, `${sp.name} cabinet`);
const clip = SHAPES[sp.shape];
const lightSpin = lum(A) > 0.52;
const spinInk = lightSpin ? K : "#ffffff";
const shadow = lightSpin ? "0 1px 0 #ffffff55" : "0 1px 3px #000c";
const cr = sp.chip;
const stepR = sp.step ?? cr;
const fr = sp.frame;
const padB = ["shield", "gem", "pent"].includes(sp.shape) ? "14px" : "0";
css += `
/* ---- ${sp.name} identity: ${sp.look} ---- */
.${p}-identity__brand { color: ${H}cc; }
.${p}-identity h1 { font-family: ${FONTS[sp.font]}; letter-spacing: ${sp.track ?? "0.1em"}; ${sp.italic ? "font-style: italic;" : ""} }
.${p}-identity h1 span { color: ${A}; text-shadow: 0 0 14px ${A}88, 0 2px 10px #000; }
[data-game-view="${id}"] .realms-well {
  border: ${fr.w}px ${fr.style} ${mix(A, D, 0.45)} !important;
  border-radius: ${fr.r}px !important;
  background: linear-gradient(165deg, ${mix(K, D, 0.38)}f2, ${mix(K, D, 0.1)}f8 55%, ${mix(K, D, 0.28)}f2) !important;
  box-shadow: inset 0 0 0 2px ${K}, inset 0 0 0 3px ${A}55, 0 14px 40px #000b, 0 0 36px ${A}22 !important;
}
.${p}-step, .${p}-bet__value, .${p}-chip {
  border: ${sp.chipBorder ?? 2}px solid ${mix(A, D, 0.6)};
  border-radius: ${cr}px;
  background: linear-gradient(180deg, ${mix(K, D, 0.3)}f5, ${mix(K, D, 0.05)}f5);
  box-shadow: inset 0 1px 0 ${H}33, inset 0 0 0 1px ${K}, 0 4px 14px #000a;
}
.${p}-ledger { background: ${K}99; border-radius: 10px; padding: 0 10px; }
.${p}-step { border-radius: ${stepR}px; font-weight: 800; }
.${p}-bet__value { border-color: ${mix(A, D, 0.35)}; font-family: ${FONTS[sp.font]}; }
.${p}-bonus { border-color: ${A}; box-shadow: inset 0 0 14px ${A}33, 0 4px 14px #000a; }
.${p}-meter strong { color: ${H}; font-family: ${FONTS[sp.font]}; }
.${p}-meter[data-winning="true"] strong { color: ${R}; text-shadow: 0 0 12px ${A}aa; }
.${p}-spin {
  border: 0;
  border-radius: 0;
  clip-path: ${clip};
  background: linear-gradient(160deg, ${R}, ${A} 55%, ${D});
  position: relative;
  isolation: isolate;
  color: ${spinInk};
  text-shadow: ${shadow};
  box-shadow: none;
  padding-bottom: ${padB};
}
.${p}-spin::before {
  content: "";
  position: absolute;
  inset: 5px;
  z-index: -1;
  clip-path: ${clip};
  background: radial-gradient(circle at 50% 35%, ${mix(A, H, 0.4)} 0%, ${A} 52%, ${mix(A, D, 0.7)} 100%);
}
.${p}-spin[data-state="busy"] { background: linear-gradient(160deg, #a8aab0, #44474d 60%, #1c1e22); color: #fff; text-shadow: 0 1px 3px #000c; }
.${p}-spin[data-state="busy"]::before { background: radial-gradient(circle at 50% 35%, #7b7f87, #2a2d33 80%); }
.${p}-spin[data-state="auto"] { background: linear-gradient(160deg, ${H}, ${A} 60%, ${D}); animation: none; color: #fff; text-shadow: 0 1px 3px #000c; }
.${p}-spin[data-state="auto"]::before { background: radial-gradient(circle at 50% 35%, ${D}, ${K} 85%); animation: ${p}-glow 1.6s ease-in-out infinite; }
.${p}-spin[data-state="free"] { background: linear-gradient(160deg, ${H}, ${R} 55%, ${D}); }
.${p}-spin[data-state="free"]::before { background: radial-gradient(circle at 50% 35%, ${H}, ${R} 60%, ${D}); }
.${p}-spin[data-state="idle"]:not(:disabled) > svg { animation: ${p}-bob 2.8s ease-in-out infinite; }
@keyframes ${p}-glow { 50% { filter: brightness(1.45); } }
@keyframes ${p}-bob { 50% { transform: translateY(-2px) scale(1.06); filter: drop-shadow(0 0 6px ${R}); } }
@media (prefers-reduced-motion: reduce) {
  .${p}-spin[data-state="auto"]::before, .${p}-spin[data-state="idle"] > svg { animation: none !important; }
}
.${p}-toast__pill { border-radius: ${Math.min(cr, 12)}px; }
`;
// ---- console
let con = fs.readFileSync(`${root}/src/games/magma-anvil/MagmaConsole.tsx`, "utf8");
const Cn = sp.cls;
con = pre(con)
  .replace(/MagmaConsole/g, Cn)
  .replace(/Magma Anvil/g, sp.name)
  .replace(
    /import \{[^}]*\} from "lucide-react";/,
    `import { ${icon(sp.bonusIcon)}, ${icon(sp.spinIcon)}, Info, Minus, Plus, Repeat2, Square, Zap } from "lucide-react";`,
  )
  .replace(/<Hammer /g, `<${icon(sp.spinIcon)} `)
  .replace(/<Flame /g, `<${icon(sp.bonusIcon)} `);
// ---- view
const view = `import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./${sp.cssName}";

/** ${sp.name} (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="${id}" skin={skin}>
      <header className="${p}-identity">
        <span className="${p}-identity__brand">${sp.tagline}</span>
        <h1>
          ${sp.t1} <span>${sp.t2}</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "${id}"} />
    </SkinnedGame>
  );
}
`;
const dir = `${root}/src/games/${id}`;
fs.writeFileSync(`${dir}/${Cn}.tsx`, con);
fs.writeFileSync(`${dir}/${sp.cssName}`, css);
fs.writeFileSync(`${dir}/GameView.tsx`, view);
// ---- wiring (CRLF-aware, idempotent)
function edit(file, fn) {
  const s = fs.readFileSync(file, "utf8");
  const nl = s.includes("\r\n") ? "\r\n" : "\n";
  fs.writeFileSync(file, fn(s, nl));
}
edit(`${root}/src/components/maxhigh/SlotControlDeck.tsx`, (s, nl) => {
  if (s.includes(`<${Cn} `)) return s;
  s = s.replace(
    `import { MagmaConsole } from "@/games/magma-anvil/MagmaConsole";`,
    (m) => m + nl + `import { ${Cn} } from "@/games/${id}/${Cn}";`,
  );
  return s.replace(
    `  if (props.gameId === "magma-anvil") return <MagmaConsole {...props} />;`,
    (m) => m + nl + `  if (props.gameId === "${id}") return <${Cn} {...props} />;`,
  );
});
edit(`${root}/src/components/maxhigh/RealmsSlot.tsx`, (s, nl) =>
  s.includes(`"${id}": "${p}"`)
    ? s
    : s.replace(`  "magma-anvil": "ma",`, (m) => m + nl + `  "${id}": "${p}",`),
);
// ---- QA script
const short = id.split("-")[0];
let qa = fs.readFileSync(`${root}/scripts/qa/magma-mobile-ui.mjs`, "utf8");
qa = pre(qa)
  .replace(/__maQA/g, `__${p}QA`)
  .replace(/magma-mobile/g, `${short}-mobile`)
  .replace(/18132/g, String(sp.port))
  .replace(/Open Magma Anvil/g, `Open ${sp.name}`)
  .replace(/Magma Anvil game/g, `${sp.name} game`);
fs.writeFileSync(`${root}/scripts/qa/${short}-mobile-ui.mjs`, qa);
console.log("generated", id);
