// Uses the documented local demo sign-in. Never runs wagers or permits external requests.
import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "../../output/production-browser-tools/node_modules/playwright/index.mjs";

const browser = await chromium.launch({ headless: true });
const out = "output/ashfall-overhaul";
const results = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route("**/*", async (route) => {
    if (new URL(route.request().url()).origin !== "http://localhost:8080") return route.abort();
    return route.continue();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://localhost:8080/slots", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Sign in", exact: true }).first().click();
  await page.getByPlaceholder("Username").fill("player1");
  await page.getByPlaceholder("Password", { exact: true }).fill("player123");
  await page.locator("form").getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByPlaceholder("Username").waitFor({ state: "hidden" });
  // All write RPCs, including heartbeat and session recording, are blocked after login.
  const blocked = [];
  await context.route("**/*", async (route) => {
    const request = route.request();
    if (new URL(request.url()).origin !== "http://localhost:8080") return route.abort();
    if (!["GET", "HEAD"].includes(request.method())) {
      blocked.push({ method: request.method(), path: new URL(request.url()).pathname });
      return route.abort();
    }
    return route.continue();
  });
  for (const [name, width, height] of [
    ["desktop", 1440, 900],
    ["mobile", 390, 844],
    ["landscape", 844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.getByRole("button", { name: "Play Ashfall Citadel", exact: true }).click();
    await page.getByRole("button", { name: "Play Now", exact: true }).click();
    await page.waitForSelector(".ashfall-spin:enabled", { timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector('[data-game-boot="ashfall-citadel"]'));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/app-after-${name}.png` });
    const before = await page.locator('[data-meter="balance"] strong').innerText();
    await page.getByRole("button", { name: "Auto Spin Settings", exact: true }).click();
    const auto = page.getByRole("dialog", { name: "Auto Spin Configuration" });
    const start = auto.getByRole("button", { name: "Start", exact: true });
    await page.waitForTimeout(400);
    const startBox = await start.boundingBox();
    assert.ok(startBox.y >= 0 && startBox.y + startBox.height <= height, "Auto Start clipped");
    await page.screenshot({ path: `${out}/app-auto-${name}.png` });
    await auto.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.locator(".ashfall-bonus").click();
    const bonus = page.getByRole("dialog", { name: "Buy Bonus", exact: true });
    await bonus.waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/app-bonus-${name}.png` });
    await bonus.getByRole("button", { name: "Close", exact: true }).click();
    assert.equal(await page.locator('[data-meter="balance"] strong').innerText(), before);
    await page.getByRole("button", { name: "Close game", exact: true }).click();
    await page.locator('[data-game-view="ashfall-citadel"]').waitFor({ state: "hidden" });
    results.push({ viewport: name, opened: true, closed: true, balanceUnchanged: true });
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    `${out}/local-app-results.json`,
    JSON.stringify({ results, errors, blocked, wagerRequests: 0 }, null, 2),
  );
  console.log(JSON.stringify({ results, errors, blockedWrites: blocked.length }, null, 2));
} finally {
  await browser.close();
}
