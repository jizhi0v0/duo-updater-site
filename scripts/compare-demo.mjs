// Compare trusted local production builds on the same Mac. Keep captures
// and measurements together outside both checkouts.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values } = parseArgs({ options: { strict: { type: "boolean" } } });
function localOrigin(url) {
  const { protocol, hostname, origin } = new URL(url);
  assert.ok(["http:", "https:"].includes(protocol) && ["localhost", "127.0.0.1", "[::1]"].includes(hostname));
  return origin;
}
assert.ok(process.env.BASELINE_URL, "Set BASELINE_URL to the reference build");
const builds = {
  baseline: localOrigin(process.env.BASELINE_URL),
  candidate: localOrigin(process.env.SITE_URL ?? "http://localhost:3000"),
};
const directory = mkdtempSync(join(tmpdir(), "duoglass-"));
const viewport = { width: 1440, height: 960 };
const deviceScaleFactor = 2;
const screenshot = (build, scene) => join(directory, `${build}-${scene}.png`);
console.log("Local comparison directory", directory);

async function openDemo(browser, build, colorScheme, visual) {
  const page = await browser.newPage({
    viewport, deviceScaleFactor, colorScheme, reducedMotion: visual ? "reduce" : "no-preference", locale: "en-US",
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  if (visual) {
    // The panel changes its relative check time five seconds after startup.
    await page.clock.setFixedTime(new Date("2026-10-25T12:00:00Z"));
  } else {
    // A Playwright clock also wraps rAF. Measure on a fresh, native clock.
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window);
      window.frameCallbacks = 0;
      window.requestAnimationFrame = callback => request(time => {
        window.frameCallbacks++;
        callback.call(window, time);
      });
    });
  }
  await page.goto(builds[build], { waitUntil: "domcontentloaded" });
  const desktop = page.locator(".pd-desktop");
  await desktop.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
  await desktop.evaluate(async node => {
    node.scrollIntoView({ block: "center" });
    const wallpaper = new Image();
    wallpaper.src = JSON.parse(getComputedStyle(node).backgroundImage.slice(4, -1));
    await Promise.all([document.fonts.ready, wallpaper.decode(), ...Array.from(node.querySelectorAll("img"), icon => {
      icon.loading = "eager";
      return icon.decode();
    })]);
  });
  async function openSettings() {
    await desktop.getByRole("button", { name: "Settings", exact: true }).click();
    const settings = desktop.locator(".pd-settings");
    await settings.waitFor();
    await page.mouse.move(1, 1);
    return settings;
  }
  async function close() {
    await page.close();
    assert.deepEqual(errors, []);
  }
  return { page, desktop, openSettings, close };
}

async function capture(browser, build, colorScheme) {
  const { page, desktop, openSettings, close } = await openDemo(browser, build, colorScheme, true);
  const scenes = {};
  async function record(name, element) {
    const scene = colorScheme + "-" + name;
    // Stable layout can precede the final paint of the glass and wallpaper.
    // Compare consecutive captures of this build before comparing builds.
    const path = screenshot(build, scene);
    let previous;
    const deadline = performance.now() + 5000;
    while (true) {
      const current = await desktop.screenshot({ path, caret: "hide" });
      if (previous?.equals(current)) break;
      assert.ok(performance.now() < deadline, `The image did not settle at ${path}`);
      previous = current;
    }
    const box = await element.boundingBox();
    const frame = await desktop.boundingBox();
    assert.ok(box && box.width && box.height);
    scenes[scene] = { ...box, x: box.x - frame.x, y: box.y - frame.y };
    return box;
  }
  await record("panel", desktop.locator(".pd-panel"));
  const settings = await openSettings();
  await settings.getByRole("searchbox").focus();
  const frame = await record("general", settings);
  assert.deepEqual([frame.width, frame.height], [680, 492]);

  const picker = settings.getByRole("combobox").first();
  await picker.click();
  const list = settings.getByRole("listbox").filter({ has: page.getByRole("option", { name: "Every 30 minutes" }) });
  const selected = list.getByRole("option", { selected: true });
  await selected.hover();
  const row = await selected.boundingBox();
  const button = await picker.boundingBox();
  assert.ok(Math.abs(row.y + row.height / 2 - button.y - button.height / 2) <= 1);
  await record("schedule", list);
  await list.getByRole("option", { name: "Every 30 minutes", exact: true }).hover();
  await record("hover", list);
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "hidden" });

  const body = settings.locator(".dg-body");
  await body.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await settings.locator("[data-setting=setappBackgroundUpdates] .dg-info").click();
  const tip = settings.getByRole("tooltip");
  await tip.waitFor();
  await page.mouse.move(1, 1);
  const help = await record("help", tip);
  assert.deepEqual([help.width, help.height], [348, 118]);
  await close();
  return scenes;
}

async function measure(browser, build, colorScheme) {
  const { page, desktop, openSettings, close } = await openDemo(browser, build, colorScheme, false);
  const settings = await openSettings();
  const body = settings.locator(".dg-body");
  await page.waitForTimeout(600);
  const idle = await desktop.evaluate(async node => {
    const start = window.frameCallbacks;
    await new Promise(resolve => setTimeout(resolve, 1000));
    const running = node.getAnimations({ subtree: true }).filter(a => a.playState === "running");
    return { callbacks: window.frameCallbacks - start, animations: running.length };
  });
  const scroll = await body.evaluate(async node => {
    if (document.hidden) throw new Error("Measurement page is not visible");
    const range = node.scrollHeight - node.clientHeight;
    const frame = () => new Promise(requestAnimationFrame);
    node.scrollTop = range;
    const start = await frame();
    let previous = start, min = node.scrollTop, max = min, up = 0, down = 0;
    const intervals = [];
    while (previous - start < 4000) {
      const time = await frame();
      intervals.push(time - previous);
      previous = time;
      // Sample the position retained from the preceding frame, before writing.
      const top = node.scrollTop;
      up = Math.max(up, max - top);
      down = Math.max(down, top - min);
      min = Math.min(min, top);
      max = Math.max(max, top);
      node.scrollTop = range * (.5 + .5 * Math.cos((time - start) * Math.PI / 1000));
    }
    intervals.sort((a, b) => a - b);
    const ms = q => +intervals[Math.floor(q * intervals.length)].toFixed(2);
    return { frames: intervals.length, moved: max - min, up, down, p50: ms(.5), p95: ms(.95), p99: ms(.99),
      over25ms: intervals.filter(t => t > 25).length };
  });
  await close();
  assert.ok(scroll.frames > 1 && scroll.up > 50 && scroll.down > 50, "Settings must scroll in both directions");
  return { idle, scroll };
}

// Decode the two PNGs in a separate page, without adding a native dependency
// or exposing reference pixels to either site.
async function compare(input, scene) {
  await input.setInputFiles(Object.keys(builds).map(build => screenshot(build, scene)));
  return input.evaluate(async node => {
    const [a, b] = await Promise.all(Array.from(node.files, file => createImageBitmap(file)));
    const { width, height } = a;
    if (width !== b.width || height !== b.height) throw new Error("Desktop dimensions changed");
    const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
    function pixels(image) {
      context.clearRect(0, 0, width, height);
      context.drawImage(image, 0, 0);
      image.close();
      return context.getImageData(0, 0, width, height).data;
    }
    const left = pixels(a), right = pixels(b);
    let changed = 0, overOne = 0, peak = 0;
    for (let i = 0; i < left.length; i += 4) {
      const diff = Math.max(Math.abs(left[i] - right[i]), Math.abs(left[i + 1] - right[i + 1]),
        Math.abs(left[i + 2] - right[i + 2]), Math.abs(left[i + 3] - right[i + 3]));
      if (diff) changed++;
      if (diff > 1) overOne++;
      peak = Math.max(peak, diff);
    }
    return { width, height, changed, overOne, peak };
  });
}

const browser = await chromium.launch({ channel: "chrome" });
try {
  const report = { chrome: browser.version(), viewport, deviceScaleFactor, runs: {}, pixels: {} };
  for (const scheme of ["light", "dark"]) {
    const runs = report.runs[scheme] = {};
    for (const build of Object.keys(builds)) {
      runs[build] = { scenes: await capture(browser, build, scheme) };
    }
  }
  for (const [scheme, runs] of Object.entries(report.runs)) {
    for (const [build, run] of Object.entries(runs)) {
      Object.assign(run, await measure(browser, build, scheme));
      console.log(scheme, build, run.idle, run.scroll);
    }
  }
  const page = await browser.newPage();
  await page.setContent('<input type="file" multiple>');
  for (const runs of Object.values(report.runs)) {
    for (const scene of Object.keys(runs.baseline.scenes)) {
      report.pixels[scene] = await compare(page.locator("input"), scene);
    }
  }
  console.table(report.pixels);
  writeFileSync(join(directory, "report.json"), JSON.stringify(report, null, 2) + "\n");
  for (const { baseline, candidate } of Object.values(report.runs)) {
    assert.deepEqual(candidate.scenes, baseline.scenes, "Resting geometry changed");
    assert.deepEqual(candidate.idle, { callbacks: 0, animations: 0 }, "Inspect idle work");
  }
  if (values.strict) {
    for (const [scene, diff] of Object.entries(report.pixels)) {
      assert.equal(diff.overOne, 0, `Inspect ${scene} in ${directory}`);
    }
  }
} finally {
  await browser.close();
}
