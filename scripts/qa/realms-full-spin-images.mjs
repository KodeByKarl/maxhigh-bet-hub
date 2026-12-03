// Replace each complete spin enclosure with a generated raster asset, preserving all callbacks.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
const queue = JSON.parse(
  execFileSync(process.execPath, ["scripts/qa/realms-overhaul.mjs", "list"], { encoding: "utf8" }),
);
const wide = new Set([
  "magma-anvil",
  "nebula-nomads",
  "orchid-oasis",
  "rocket-rendezvous",
  "steamforge-express",
  "tesla-tower",
  "thunderbird-totem",
]);
const ids = process.argv.slice(2);
for (const [id, component, p, stem] of queue.filter(([id]) => !ids.length || ids.includes(id))) {
  const original = `output/realms-full-spin/${id}.png`;
  if (!fs.existsSync(original)) throw Error(`Complete container image missing: ${id}`);
  const target = `public/images/controls/realms-full-spin/${id}-v1.webp`;
  fs.mkdirSync("public/images/controls/realms-full-spin", { recursive: true });
  await sharp(original)
    .resize({ width: wide.has(id) ? 1024 : 512, withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(target);
  const metadata = await sharp(target).metadata();
  if (!metadata.hasAlpha) throw Error(`${id}: transparency missing`);
  const sourceFile = `src/games/${id}/${component}Console.tsx`;
  const originalSource = fs.readFileSync(sourceFile, "utf8");
  const backup = `output/realms-full-spin/${component}Console.tsx.before`;
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, originalSource);
  let source = originalSource;
  const spin = new RegExp(
    `(<button\\s+type="button"\\s+className="${p}-spin"[\\s\\S]*?data-state=\\{state\\}\\s*>)[\\s\\S]*?(</button>)`,
  );
  if (!spin.test(source)) throw Error(`${id}: spin button not found`);
  source = source.replace(
    spin,
    `$1\n          <img className="${p}-spin__art" src="/images/controls/realms-full-spin/${id}-v1.webp" alt="" aria-hidden="true" draggable={false} />\n          <span className="${p}-spin__label">{spinLabel}</span>\n        $2`,
  );
  source = source.replace(
    /import \{ realmsAssetBase \} from "@\/components\/maxhigh\/realms\/theme";\r?\n/,
    "",
  );
  const iconImport = /import \{([^}]+)\} from "lucide-react";/;
  const match = source.match(iconImport);
  if (match) {
    const rest = source.replace(iconImport, "");
    const names = match[1]
      .split(",")
      .map((n) => n.trim())
      .filter((n) => new RegExp(`\\b${n}\\b`).test(rest));
    source = source.replace(iconImport, `import { ${names.join(", ")} } from "lucide-react";`);
  }
  fs.writeFileSync(sourceFile, source);
  const cssFile = `src/games/${id}/${stem}-layout.css`;
  let css = fs.readFileSync(cssFile, "utf8").split("/* COMPLETE SPIN ENCLOSURE IMAGE")[0];
  const scope = `[data-game-view="${id}"]`;
  css += `\n/* COMPLETE SPIN ENCLOSURE IMAGE — frame, housing and press surface are all in the raster. */
${scope} .${p}-spin-mount {
  position:relative; ${id === 'moonwell-mysteries' ? 'display:block!important;' : ''} padding:0!important; border:0!important; border-radius:0!important;
  background:transparent!important; box-shadow:none!important; clip-path:none!important;
}
${scope} .${p}-spin-mount::before, ${scope} .${p}-spin-mount::after { display:none!important; }
${scope} .${p}-spin {
  position:relative; display:block; width:100%!important; height:100%!important;
  max-width:none!important; max-height:none!important; padding:0!important;
  border:0!important; border-radius:0!important; background:transparent!important;
  box-shadow:none!important; clip-path:none!important; mask:none!important;
  filter:none; animation:none!important; overflow:visible;
}
${scope} .${p}-spin::before, ${scope} .${p}-spin::after { display:none!important; }
${scope} .${p}-spin .${p}-spin__art {
  position:absolute; inset:0; display:block; width:100%!important; height:100%!important;
  object-fit:fill; pointer-events:none; user-select:none; animation:none!important;
  filter:none; transform:none; rotate:none;
}
${scope} .${p}-spin .${p}-spin__label {
  position:absolute; ${wide.has(id) ? "inset:0 12% 0 38%;" : ["northwind-narwhal", "obsidian-oracle", "stag-spirit-glade"].includes(id) ? "inset:80% 10% 6%;" : id === "snowglobe-sorcery" ? "inset:74% 12% 8%;" : "inset:64% 10% 12%;"}
  display:grid; place-items:center; padding:0; margin:0; border:0; background:none;
  color:#fff6e5; font:800 clamp(10px,2.8cqw,14px)/1.1 "Segoe UI",sans-serif;
  letter-spacing:.1em; text-align:center; text-transform:uppercase;
  text-shadow:0 1px 3px #000,0 0 5px #000b; pointer-events:none;
}
${scope} .${p}-spin[data-state="busy"] .${p}-spin__art { filter:brightness(.85); }
`;
  fs.writeFileSync(cssFile, css);
  console.log(`Full container image installed: ${id} (${metadata.width}×${metadata.height})`);
}
