// Capture the site's sample data in a fresh browser, without the visitor's
// desktop or installed apps. Run against a local production build on macOS.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const site = new URL(process.env.SITE_URL ?? "http://localhost:3000");
assert.ok(["http:", "https:"].includes(site.protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname));
const sample = JSON.parse(readFileSync(new URL("../content/demo-apps.json", import.meta.url), "utf8"));
const browser = await chromium.launch({ channel: "chrome" });
const shots = new Map();
try {
  for (const colorScheme of ["light", "dark"]) {
    const page = await browser.newPage({
      viewport: { width: 420, height: 680 }, deviceScaleFactor: 2,
      locale: "en-US", colorScheme, reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    // Keep the relative check time at “just now” while assets load.
    await page.clock.setFixedTime(new Date());
    await page.goto(site.origin, { waitUntil: "domcontentloaded" });
    // Show the live panel at its display width, with room for its shadow.
    await page.addStyleTag({ content: `
      .menu-bar-shot > .pd-desktop {
        display: block;
        position: fixed;
        inset: 0;
        z-index: 100;
        border-radius: 0;
      }
      .menu-bar-shot > picture { display: none; }
    ` });
    const desktop = page.locator(".pd-desktop");
    await page.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
    assert.equal(await desktop.locator(".pd-self span").innerText(), "v" + sample.selfVersion);
    await desktop.evaluate(async node => {
      const wallpaper = new Image();
      wallpaper.src = JSON.parse(getComputedStyle(node).backgroundImage.slice(4, -1));
      const icons = Array.from(node.querySelectorAll("img"), image => {
        image.loading = "eager";
        return image.decode();
      });
      await Promise.all([document.fonts.ready, wallpaper.decode(), ...icons]);
      // Move the section's top padding out of view to show the last version.
      node.querySelector(".pd-list").scrollTop = 9;
    });
    await page.mouse.move(1, 1);
    assert.deepEqual(await desktop.boundingBox(), { x: 0, y: 0, ...page.viewportSize() });
    shots.set(colorScheme, await page.screenshot({ animations: "disabled" }));
    await page.close();
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
for (const [scheme, bytes] of shots) {
  writeFileSync(new URL(`../public/demo/menu-${scheme}.png`, import.meta.url), bytes);
}
