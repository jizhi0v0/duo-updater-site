import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium, firefox, webkit } from "playwright";

const url = process.env.SITE_URL ?? "http://localhost:3000";
const engine = process.env.BROWSER ?? "webkit";
let browser;

before(async () => {
  browser = engine === "chrome" ? await chromium.launch({ channel: "chrome" })
    : await ({ webkit, firefox, chromium })[engine].launch();
});
after(async () => browser?.close());

async function desktop(t, options = {}, { path = "/", settings = "Settings" } = {}) {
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
  await page.goto(new URL(path, url).href, { waitUntil: "domcontentloaded" });
  await page.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
  const menu = page.locator(".pd-menubar-item");
  const gear = page.getByRole("button", { name: settings, exact: true });
  const frame = page.locator(".pd-settings");
  await gear.click();
  await frame.waitFor();
  const button = name => frame.getByRole("button", { name, exact: true });
  const search = frame.getByRole("searchbox");
  return { page, frame, search, button, menu, gear };
}

test("the gear opens one desktop window with its own minimum size, zoom and restore position", async t => {
  const { page, frame, menu, gear, button } = await desktop(t);
  const start = await frame.boundingBox();
  assert.equal(start.width, 680);
  assert.equal(start.height, 492);
  assert.equal((await frame.locator(".dg-sidebar").boundingBox()).width, 212);
  const move = async (x, y, dx, dy) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy);
    await page.mouse.up();
  };
  await move(start.x + 450, start.y + 23, 36, 20);
  assert.deepEqual(await frame.boundingBox(), { ...start, x: start.x + 36, y: start.y + 20 });
  const moved = await frame.boundingBox();
  await move(moved.x + 679, moved.y + 491, -50, -50);
  const resized = await frame.boundingBox();
  assert.deepEqual(resized, { ...moved, width: 660 });
  await frame.locator(".dg-toolbar").dblclick();
  const stage = await page.locator(".pd-workspace").boundingBox();
  const filled = await frame.boundingBox();
  assert.equal(filled.width, stage.width - 16);
  assert.equal(filled.height, stage.height - 16);
  await button("Restore size for Settings").click({ modifiers: ["Alt"] });
  assert.deepEqual(await frame.boundingBox(), resized);
  await button("Zoom for Settings").press("ArrowDown");
  await button("Tile right").click();
  const tiled = await frame.boundingBox();
  assert.equal(tiled.x + tiled.width, stage.x + stage.width - 8);
  await button("Minimize Settings").click();
  await frame.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement.className), "pd-restore");
  await page.keyboard.press("Enter");
  assert.deepEqual(await frame.boundingBox(), tiled);
  await button("Close Settings").click();
  assert.ok(await menu.evaluate(node => document.activeElement === node));
  await menu.click();
  await gear.click();
  assert.deepEqual(await frame.boundingBox(), tiled);
  assert.equal(await frame.count(), 1);
});

test("dragging the right edge keeps the left edge fixed at the desktop recovery limit", async t => {
  const { frame, page, button } = await desktop(t);
  await button("Zoom for Settings").click();
  const full = await frame.boundingBox();
  const right = box => box.x + box.width;
  const y = full.y + 24;
  await page.mouse.move(right(full) - 50, y);
  await page.mouse.down();
  await page.mouse.move(full.x + 10, y);
  await page.mouse.up();
  const limit = await frame.boundingBox();
  assert.ok(limit.x < full.x);
  assert.equal(limit.width, full.width);
  await frame.press("Shift+ArrowLeft");
  assert.deepEqual(await frame.boundingBox(), limit);
  await frame.press("ArrowRight");
  await frame.press("ArrowRight");
  const near = await frame.boundingBox();
  assert.equal(near.x, limit.x + 20);
  const edge = right(near) - 1;
  await page.mouse.move(edge, y + 120);
  await page.mouse.down();
  await page.mouse.move(edge - 12, y + 120);
  assert.deepEqual(await frame.boundingBox(), { ...near, width: near.width - 12 });
  await page.mouse.move(edge - 60, y + 120);
  await page.mouse.up();
  assert.deepEqual(await frame.boundingBox(), { ...near, width: near.width - 20 });
});

test("navigation, hit locations, keyboard focus and search survive sidebar changes", async t => {
  const { page, frame, button, search } = await desktop(t, { colorScheme: "dark" });
  const list = frame.getByRole("listbox");
  const title = frame.locator(".dg-toolbar");
  const rows = list.getByRole("option");
  assert.equal(await rows.count(), 13);
  assert.equal(await list.getByRole("group").count(), 3);
  assert.ok(await search.evaluate(input => document.activeElement === input));
  await rows.first().click();
  await page.keyboard.press("ArrowDown");
  assert.equal(await title.innerText(), "Automatic Updates");
  await page.keyboard.press("End");
  assert.equal(await title.innerText(), "Diagnostics");
  await search.fill("rollback");
  assert.equal(await rows.first().innerText(), "Backups");
  await search.fill(" ＴＥＳＴＦＬＩＧＨＴ ");
  await search.press("ArrowDown");
  assert.equal(await title.innerText(), "Diagnostics");
  await search.press("Tab");
  await page.keyboard.press("Enter");
  await frame.locator("[data-setting=testFlightDetection][data-revealed]").waitFor();
  assert.equal(await title.innerText(), "General");
  assert.equal(await search.inputValue(), " ＴＥＳＴＦＬＩＧＨＴ ");
  await button("Hide sidebar").click();
  assert.equal(await search.count(), 0);
  await button("Show sidebar").click();
  assert.ok(await search.evaluate(input => document.activeElement === input));
  await search.fill("Lumen");
  assert.equal(await rows.count(), 2);
  await rows.last().click();
  assert.match(await frame.locator(".result-preview").innerText(), /Skipped versions\s*Lumen 2\.0/);
  await search.fill("No such setting".repeat(25));
  await frame.getByRole("status").waitFor();
  await search.press("Escape");
  assert.equal(await rows.count(), 13);
  await search.fill("token");
  await button("Clear").click();
  assert.ok(await search.evaluate(input => document.activeElement === input));
});

for (const [locale, settings] of Object.entries({
  "zh-hans": "设置", "zh-hant": "設定", it: "Impostazioni", ja: "設定", ru: "Настройки",
})) {
  test(`filtering groups with identical translated names leaves no stale options in ${locale}`, async t => {
    const { frame, search } = await desktop(t, {}, { path: "/" + locale, settings });
    const rows = frame.getByRole("listbox").getByRole("option");
    const original = await rows.allTextContents();
    assert.equal(original.length, 13);
    assert.equal(new Set(original).size, 13);
    for (const [query, names] of [["orbit", ["Orbit"]], ["lumen", ["Lumen", "Lumen 2.0"]]]) {
      for (let i = 0; i < query.length; ++i) {
        await search.press(query[i]);
        const entries = await rows.allTextContents();
        const labels = await rows.locator(".dg-list-label > span").allTextContents();
        assert.equal(new Set(entries).size, entries.length);
        assert.deepEqual(labels.slice(-names.length), names);
        if (i >= 2) assert.deepEqual(labels, names);
      }
      await search.press("Escape");
      assert.deepEqual(await rows.allTextContents(), original);
    }
  });
}

test("General controls, conditional copy and the menu use the same session preferences", async t => {
  const { page, frame, menu, gear, button } = await desktop(t);
  const field = key => frame.locator('[data-setting="' + key + '"]');
  const picker = key => field(key).getByRole("combobox");
  const footer = frame.locator(".dg-form-footer").first();
  assert.equal(await frame.getByRole("checkbox").count(), 9);
  assert.equal(await frame.getByRole("combobox").count(), 4);
  assert.deepEqual(await frame.getByRole("checkbox").evaluateAll(nodes => nodes.map(n => n.checked)),
    [false, true, true, true, true, true, true, false, false]);
  const frequency = picker("checkFrequency");
  assert.equal(await frequency.inputValue(), "six");
  assert.equal(await frequency.locator("option").count(), 6);
  assert.match(await footer.innerText(), /Homebrew/);
  await frequency.selectOption("five");
  assert.match(await footer.innerText(), /60\/hour/);
  await frequency.selectOption("half");
  assert.doesNotMatch(await footer.innerText(), /60\/hour/);
  await frequency.selectOption("manual");
  assert.doesNotMatch(await footer.innerText(), /Homebrew|Command-line tools/);
  await field("hideDockIcon").getByRole("checkbox").uncheck();
  assert.equal(await frame.locator(".dg-form-group").first().locator(".dg-form-footer").count(), 0);
  await field("appRuntimeTags").getByRole("checkbox").uncheck();
  assert.equal(await picker("appStoreUpdates").inputValue(), "full");
  assert.equal(await picker("appStoreUpdates").locator("option").count(), 1);
  assert.equal(await picker("selfUpdatingApps").inputValue(), "overwrite");
  await picker("selfUpdatingApps").selectOption("defer");
  assert.match(await field("selfUpdatingApps").innerText(), /Nothing touches/);
  assert.equal(await picker("testFlightDetection").inputValue(), "off");
  await picker("testFlightDetection").selectOption("fresh");
  assert.match(await field("testFlightDetection").innerText(), /once an hour/);
  await field("brewFallback").getByRole("button").click();
  await frame.locator(".setting-help").waitFor();
  await button("Close Settings").click();
  assert.equal(await menu.locator(".pd-badge").count(), 0);
  await menu.click();
  assert.equal(await page.locator(".pd-mark:visible").count(), 0);
  await gear.click();
  assert.equal(await frequency.inputValue(), "manual");
  assert.equal(await picker("testFlightDetection").inputValue(), "fresh");
});

test("concurrency clamps, stops on blur and updates the searchable title", async t => {
  const { page, frame, search, button } = await desktop(t);
  const spin = frame.getByRole("spinbutton");
  const value = async () => Number(await spin.getAttribute("aria-valuenow"));
  assert.equal(await value(), 12);
  await spin.press("Home");
  await spin.press("ArrowDown");
  assert.equal(await value(), 1);
  assert.ok(await button("Decrease").isDisabled());
  await spin.press("End");
  assert.equal(await value(), 32);
  assert.ok(await button("Increase").isDisabled());
  await spin.press("ArrowDown");
  assert.equal(await value(), 31);
  await button("Decrease").hover();
  await page.mouse.down();
  await page.waitForFunction(() => Number(document.querySelector('[role=spinbutton]').getAttribute("aria-valuenow")) < 30);
  await search.focus();
  const stopped = await value();
  await page.waitForTimeout(240);
  await page.mouse.up();
  assert.equal(await value(), stopped);
  await search.fill("Check up to " + stopped);
  assert.equal(await frame.getByRole("listbox").getByRole("option").count(), 1);
});

test("narrow sidebar supports repeated arrows before activation and the phone retains the static fallback", async t => {
  const { page, frame, button, search } = await desktop(t, { viewport: { width: 585, height: 820 } });
  await button("Show sidebar").click();
  await search.press("Tab");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  assert.ok(await frame.getByRole("listbox").isVisible());
  await page.keyboard.press("Enter");
  assert.equal(await frame.locator(".dg-toolbar").innerText(), "Notifications");
  assert.ok(await button("Show sidebar").evaluate(node => document.activeElement === node));
  await button("Show sidebar").click();
  await frame.getByRole("option", { name: "GitHub", exact: true }).click();
  assert.equal(await frame.locator(".dg-toolbar").innerText(), "GitHub");
  assert.ok(await button("Show sidebar").isVisible());
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.locator(".menu-bar-shot .shot-narrow").isVisible());
  assert.ok(await frame.isHidden());
  assert.ok(await page.locator(".cta .button").first().isVisible());
});

test("the foreground menu keeps search focus when the desktop widens", async t => {
  const { page, frame, menu } = await desktop(t, { viewport: { width: 585, height: 820 } });
  await menu.click();
  const search = page.locator(".pd-search input");
  await search.focus();
  await page.setViewportSize({ width: 1440, height: 960 });
  await frame.getByRole("listbox").waitFor();
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  assert.ok(await search.evaluate(node => document.activeElement === node));
});

test("secondary presses on the inactive frame and green button preserve the foreground search", async t => {
  const { page, frame, menu, button } = await desktop(t);
  await menu.click();
  const input = page.locator(".pd-search input");
  await input.focus();
  const box = await frame.boundingBox();
  const green = button("Zoom for Settings");
  for (const press of [
    () => page.mouse.click(box.x + 130, box.y + 24, { button: "right" }),
    () => green.click({ button: "right" }),
    () => green.click({ modifiers: ["Control"] }),
  ]) {
    await press();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await menu.getAttribute("aria-expanded"), "true");
    assert.ok(await input.evaluate(node => document.activeElement === node));
    assert.equal(await frame.getByRole("dialog").count(), 0);
    assert.deepEqual(await frame.boundingBox(), box);
  }
  await frame.getByRole("searchbox").click();
  await green.click({ button: "right" });
  await button("Tile left").waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await green.evaluate(node => document.activeElement === node));
});

test("closing before a search reveal cancels the scroll and highlight", async t => {
  const { frame, page, search, button, menu, gear } = await desktop(t, { reducedMotion: "no-preference" });
  const body = frame.locator(".dg-body");
  const frequency = frame.locator("[data-setting=checkFrequency] select");
  await frequency.selectOption("daily");
  await body.evaluate(node => { node.scrollTop = 271; });
  await search.fill("TestFlight");
  await search.press("Tab");
  await page.keyboard.press("Enter");
  await button("Close Settings").press("Enter");
  await frame.waitFor({ state: "hidden" });
  await page.waitForTimeout(450);
  await menu.click();
  await gear.click();
  await page.locator(".pd-settings:not([data-motion])").waitFor();
  assert.equal(await frame.locator("[data-revealed]").count(), 0);
  assert.equal(await body.evaluate(node => node.scrollTop), 271);
  assert.equal(await frequency.inputValue(), "daily");
});

test("restoring a folded window with a hidden sidebar focuses its toggle", async t => {
  const { page, frame, button } = await desktop(t, { reducedMotion: "no-preference" });
  await button("Hide sidebar").press("Enter");
  await button("Minimize Settings").press("Enter");
  await frame.waitFor({ state: "hidden" });
  await page.locator(".pd-restore").press("Enter");
  await page.locator(".pd-settings:not([data-motion])").waitFor();
  assert.ok(await button("Show sidebar").evaluate(node => document.activeElement === node));
});

test("reversing the fold returns to the same scrolled form", async t => {
  const { page, frame, button } = await desktop(t, { reducedMotion: "no-preference" });
  const body = frame.locator(".dg-body");
  await body.evaluate(node => { node.scrollTop = 350; });
  await button("Minimize Settings").click();
  await page.locator(".pd-settings[data-folding]").waitFor();
  await page.locator(".pd-restore").click();
  await page.locator(".pd-settings:not([data-motion])").waitFor();
  assert.equal(await body.evaluate(node => node.scrollTop), 350);
  assert.equal(await frame.locator("[data-folding]").count(), 0);
  assert.ok(await frame.getByRole("searchbox").evaluate(node => node === document.activeElement));
});
