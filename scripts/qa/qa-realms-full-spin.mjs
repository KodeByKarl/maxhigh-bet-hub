import fs from "node:fs";
import { spawn, execFileSync } from "node:child_process";
const queue = JSON.parse(
  execFileSync(process.execPath, ["scripts/qa/realms-overhaul.mjs", "list"], { encoding: "utf8" }),
);
for (const [id, , p] of queue) {
  const file = `scripts/qa/${id.split("-")[0]}-mobile-ui.mjs`;
  let qa = fs.readFileSync(file, "utf8");
  if (!qa.includes("fullSpinImage:")) {
    const info = `fullSpinImage: (() => { const button=document.querySelector('.${p}-spin'); const mount=document.querySelector('.${p}-spin-mount'); const art=button.querySelector('img'); const style=getComputedStyle(button); const shell=getComputedStyle(mount); return {src:art.currentSrc, button:rect(button), image:rect(art), mount:rect(mount), surface:style.backgroundImage, color:style.backgroundColor, border:style.borderTopWidth, shellSurface:shell.backgroundImage, shellColor:shell.backgroundColor, shellBorder:shell.borderTopWidth}; })(),\n          `;
    qa = qa.replace(
      "brokenImages: [...document.images]",
      info + "brokenImages: [...document.images]",
    );
    const assertions = `const full=geometry.fullSpinImage;\n        assert.ok(full.src.includes('/realms-full-spin/'), 'complete enclosure asset required');\n        for(const edge of ['x','y','w','h']) { assert.ok(Math.abs(full.image[edge]-full.button[edge])<1, 'image must cover whole button'); assert.ok(Math.abs(full.button[edge]-full.mount[edge])<1, 'button must cover whole spin enclosure'); }\n        assert.equal(full.surface,'none'); assert.equal(full.shellSurface,'none');\n        assert.equal(full.border,'0px'); assert.equal(full.shellBorder,'0px');\n        assert.equal(full.color,'rgba(0, 0, 0, 0)'); assert.equal(full.shellColor,'rgba(0, 0, 0, 0)');\n        `;
    qa = qa.replace(
      "assert.equal(geometry.scroll, false);",
      assertions + "assert.equal(geometry.scroll, false);",
    );
    fs.writeFileSync(file, qa);
  }
}
const pending = [...queue],
  results = [];
async function worker() {
  while (pending.length) {
    const [id] = pending.shift();
    const file = `output/realms-full-spin/${id}.qa.log`;
    const fd = fs.openSync(file, "w");
    const code = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ["scripts/qa/realms-overhaul.mjs", "layout-qa", id], {
        windowsHide: true,
        stdio: ["ignore", fd, fd],
      });
      child.once("error", reject);
      child.once("exit", resolve);
    });
    fs.closeSync(fd);
    results.push({ id, code, log: file });
    console.log(`${code === 0 ? "PASS" : "FAIL"} complete image enclosure ${id}`);
  }
}
await Promise.all([worker(), worker(), worker()]);
fs.writeFileSync("output/realms-full-spin/qa-results.json", JSON.stringify(results, null, 2));
if (results.some((x) => x.code !== 0)) process.exitCode = 1;
