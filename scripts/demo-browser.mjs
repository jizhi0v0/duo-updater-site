import assert from "node:assert/strict";
import { after, before } from "node:test";
import { chromium, firefox, webkit } from "playwright";

const url = process.env.SITE_URL ?? "http://localhost:3000";
const engine = process.env.BROWSER ?? "webkit";
let browser;

before(async () => {
  browser = engine === "chrome" ? await chromium.launch({ channel: "chrome" })
    : await ({ webkit, firefox, chromium })[engine].launch();
});
after(async () => browser?.close());

export async function sitePage(t, { clock, ...options } = {}, path = "/") {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 }, colorScheme: "light", reducedMotion: "reduce", ...options,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  // Install the clock before hydration so every deadline, including the
  // first background check, uses the same timer implementation.
  if (clock) await page.clock.install({ time: new Date("2026-10-25T12:00:00Z") });
  await page.goto(new URL(path, url).href, { waitUntil: "domcontentloaded" });
  return page;
}

export async function demoPage(t, options, path) {
  const page = await sitePage(t, options, path);
  await page.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
  const menu = page.locator(".pd-menubar-item");
  return { page, menu, panel: page.locator(".pd-panel") };
}
