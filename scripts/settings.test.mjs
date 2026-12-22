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

async function choose(picker, name) {
  await picker.click();
  await picker.page().getByRole("option", { name, exact: true }).click();
  assert.equal(await picker.innerText(), name);
}

test("the picker aligns the checked row, separates hover from selection and cancels on Escape", async t => {
  const { page, frame } = await desktop(t, { colorScheme: "dark" });
  const picker = frame.getByRole("combobox", { name: "Check for updates" });
  await picker.click();
  const list = frame.getByRole("listbox", { name: "Check for updates" });
  const six = list.getByRole("option", { name: "Every 6 hours" });
  const hour = list.getByRole("option", { name: "Every hour" });
  const button = await picker.boundingBox();
  const row = await six.boundingBox();
  assert.ok(Math.abs(button.y + button.height / 2 - row.y - row.height / 2) <= 1);
  assert.equal(await picker.evaluate(el => getComputedStyle(el).outlineStyle), "none");
  await hour.hover();
  assert.equal(await picker.getAttribute("aria-activedescendant"), await hour.getAttribute("id"));
  assert.equal(await six.getAttribute("aria-selected"), "true");
  await page.keyboard.press("Escape");
  assert.ok(await list.isHidden());
  assert.equal(await picker.innerText(), "Every 6 hours");
  assert.ok(await picker.evaluate(el => el === document.activeElement));
  assert.equal(await picker.evaluate(el => getComputedStyle(el).outlineStyle), "none");
  await choose(picker, "Every hour");
  assert.equal(await picker.evaluate(el => getComputedStyle(el).outlineStyle), "none");
  await picker.press("Space");
  await picker.press("Home");
  await picker.press("ArrowDown");
  await picker.press("Enter");
  assert.equal(await picker.innerText(), "Every 5 minutes");
  assert.ok(await picker.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== "none"));
  await picker.click();
  await frame.locator(".dg-toolbar").click();
  assert.ok(await list.isHidden());
});

test("keyboard focus reaches both accessories and mouse drag commits exactly the row released", async t => {
  const { page, frame } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  await frame.getByRole("checkbox").first().focus();
  await page.keyboard.press("Tab");
  assert.ok(await picker.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== "none"));
  await picker.press("Space");
  await picker.press("Escape");
  assert.ok(await picker.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== "none"));
  await picker.hover();
  await page.mouse.down();
  const target = await frame.getByRole("option", { name: "Once a day" }).boundingBox();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 5 });
  await page.mouse.up();
  assert.equal(await picker.innerText(), "Once a day");
  assert.equal(await picker.getAttribute("aria-expanded"), "false");

  const item = frame.locator("[data-setting=setappBackgroundUpdates]");
  await item.getByRole("checkbox").focus();
  await page.keyboard.press("Tab");
  await frame.getByRole("tooltip").waitFor();
  assert.ok(await item.getByRole("button").evaluate(el => el === document.activeElement));
  await page.keyboard.press("Escape");
  assert.ok(await frame.getByRole("tooltip").isHidden());
});

test("secondary gestures preserve the choice and the next keyboard focus", async t => {
  const { page, frame } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  await frame.getByRole("checkbox").first().focus();
  await picker.click({ modifiers: ["Control"] });
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
  await page.keyboard.press("Tab");
  assert.ok(await picker.evaluate(el => document.activeElement === el && getComputedStyle(el).outlineStyle !== "none"));
  await picker.press("Space");
  const five = frame.getByRole("option", { name: "Every 5 minutes" });
  await five.click({ modifiers: ["Control"] });
  assert.equal(await picker.innerText(), "Every 6 hours");
  assert.doesNotMatch(await frame.locator(".dg-form-footer").first().innerText(), /60\/hour/);
});

test("releasing Control before the mouse button does not open or commit the picker", async t => {
  const { page, frame } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  const secondaryPress = async target => {
    await target.hover();
    await page.keyboard.down("Control");
    await page.mouse.down();
    await page.keyboard.up("Control");
    await page.mouse.up();
  };
  await secondaryPress(picker);
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
  await picker.click();
  await secondaryPress(frame.getByRole("option", { name: "Every 5 minutes" }));
  assert.equal(await picker.innerText(), "Every 6 hours");
  assert.equal(await frame.locator(".rate-caution").count(), 0);
  await page.keyboard.press("Escape");
  await choose(picker, "Every hour");
});

test("the picker label forwards an ordinary click but neither Control release order", async t => {
  const { page, frame } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  const label = frame.locator("[data-setting=checkFrequency] label");
  for (const open of [false, true]) {
    for (const releaseControlFirst of [true, false]) {
      await label.hover();
      await page.keyboard.down("Control");
      await page.mouse.down();
      if (releaseControlFirst) await page.keyboard.up("Control");
      await page.mouse.up();
      if (!releaseControlFirst) await page.keyboard.up("Control");
      assert.equal(await picker.getAttribute("aria-expanded"), String(open));
    }
    await label.click();
    assert.equal(await picker.getAttribute("aria-expanded"), String(!open));
  }
  assert.equal(await picker.innerText(), "Every 6 hours");
});

test("a new press on the label cannot continue a drag from the picker arrow", async t => {
  const { page, frame } = await desktop(t);
  const row = frame.locator("[data-setting=checkFrequency]");
  const picker = row.getByRole("combobox");
  const box = await picker.boundingBox();
  const hour = row.getByRole("option", { name: "Every hour", exact: true });
  for (const releaseControlFirst of [true, false]) {
    // Release on the exposed arrow, outside the newly opened list.
    await page.mouse.click(box.x + box.width - 4, box.y + box.height / 2);
    await hour.waitFor();
    await row.locator("label").hover();
    await page.keyboard.down("Control");
    await page.mouse.down();
    await hour.hover();
    if (releaseControlFirst) await page.keyboard.up("Control");
    await page.mouse.up();
    if (!releaseControlFirst) await page.keyboard.up("Control");
    assert.equal(await picker.innerText(), "Every 6 hours");
    assert.equal(await picker.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Escape");
  }
  await choose(picker, "Every hour");
});

test("dragging out of the picker and releasing on its label dismisses without a choice", async t => {
  const { page, frame } = await desktop(t);
  const row = frame.locator("[data-setting=checkFrequency]");
  const picker = row.getByRole("combobox");
  const label = row.locator("label");
  await picker.hover();
  await page.mouse.down();
  await row.getByRole("listbox").waitFor();
  await label.hover();
  await page.mouse.up();
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
  assert.equal(await picker.innerText(), "Every 6 hours");
  await label.click();
  await row.getByRole("option", { name: "Once a day" }).click();
  assert.equal(await picker.innerText(), "Once a day");
});

test("a secondary button release cannot finish a primary drag", async t => {
  const { page, frame } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  await picker.hover();
  await page.mouse.down();
  await frame.getByRole("option", { name: "Every 5 minutes" }).hover();
  await page.mouse.down({ button: "right" });
  await page.mouse.up();
  await page.mouse.up({ button: "right" });
  assert.equal(await picker.innerText(), "Every 6 hours");
  assert.equal(await frame.locator(".rate-caution").count(), 0);
});

test("Escape cancels a held press even if the keyboard reopens the menu before release", async t => {
  const { page, frame } = await desktop(t, { reducedMotion: "no-preference" });
  const picker = frame.getByRole("combobox").first();
  const cancel = async () => {
    assert.equal(await picker.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Escape");
    await frame.locator(".dg-picker-menu:popover-open").waitFor({ state: "detached" });
  };
  for (const reopen of [false, true]) {
    await picker.hover();
    await page.mouse.down();
    await cancel();
    if (reopen) {
      await page.keyboard.press("Space");
      await cancel();
    }
    await page.mouse.up();
    assert.equal(await picker.getAttribute("aria-expanded"), "false");
  }
  await choose(picker, "Every hour");
});

test("a press on the open picker chevron cannot undo keyboard dismissal or selection", async t => {
  const { page, frame } = await desktop(t, { reducedMotion: "no-preference" });
  const picker = frame.getByRole("combobox").first();
  const menu = frame.locator(".dg-picker-menu:popover-open");
  for (const action of ["cancel", "choose", "click"]) {
    await picker.click();
    await menu.waitFor();
    const box = await picker.boundingBox();
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
    await page.mouse.down();
    if (action !== "click") {
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "detached" });
      await page.keyboard.press("Space");
      await menu.waitFor();
      if (action === "choose") await page.keyboard.press("ArrowDown");
      await page.keyboard.press(action === "choose" ? "Enter" : "Escape");
      await menu.waitFor({ state: "detached" });
    }
    await page.mouse.up();
    assert.equal(await picker.getAttribute("aria-expanded"), "false");
    assert.equal(await picker.innerText(), action === "cancel" ? "Every 6 hours" : "Once a day");
  }
});

test("a clamped menu highlights the row at the press without committing on release", async t => {
  const { page, frame } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  await picker.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 48));
  const box = await picker.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const list = frame.getByRole("listbox", { name: "Check for updates" });
  const under = await list.evaluate((el, [x, y]) => {
    const row = document.elementFromPoint(x, y)?.closest('[role="option"]');
    return row && el.contains(row) && row.id;
  }, [x, y]);
  assert.ok(under);
  assert.notEqual(under, await list.getByRole("option", { selected: true }).getAttribute("id"));
  assert.equal(await list.locator("[data-active]").getAttribute("id"), under);
  await page.mouse.up();
  assert.equal(await picker.innerText(), "Every 6 hours");
  assert.ok(await list.isVisible());
});

for (const reducedMotion of ["reduce", "no-preference"]) {
  test(`keyboard scrolling and Tab from a clipped explanation (motion: ${reducedMotion})`, async t => {
    const { page, frame } = await desktop(t, { viewport: { width: 1000, height: 210 }, reducedMotion });
    // Wait for both the desktop scroll and the window's opening transform.
    await frame.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    await page.waitForFunction(() => {
      const bounds = document.querySelector(".pd-desktop").getBoundingClientRect();
      return Math.abs(bounds.top + bounds.bottom - innerHeight) < 2;
    });
    const item = frame.locator("[data-setting=setappBackgroundUpdates]");
    await frame.locator(".dg-body").evaluate(n => { n.scrollTop = n.scrollHeight; });
    await item.getByRole("button").evaluate(el => el.scrollIntoView({ block: "center" }));
    await item.getByRole("checkbox").focus();
    await page.keyboard.press("Tab");
    const tip = item.getByRole("tooltip");
    await tip.waitFor();
    const pos = () => tip.evaluate(el => {
      const text = el.firstElementChild;
      return [text.scrollTop, text.scrollHeight - text.clientHeight, window.scrollY];
    });
    const [top, end, pageY] = await pos();
    assert.ok(top === 0 && end > 0);
    await page.keyboard.press("ArrowDown");
    assert.ok((await pos())[0] > 0);
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    assert.deepEqual(await pos(), [end, end, pageY]);
    await page.keyboard.press("Home");
    assert.deepEqual(await pos(), [0, end, pageY]);
    await page.keyboard.press("End");
    assert.deepEqual(await pos(), [end, end, pageY]);
    // WebKit may skip the checkbox. Tab should reach a control on the next row
    // immediately and stay there even when the old tooltip finishes fading.
    const next = frame.locator("[data-setting=brewFallback]");
    const onNextControl = () => next.evaluate(row => [...row.querySelectorAll("input, button")].includes(document.activeElement));
    await page.keyboard.press("Tab");
    assert.ok(await onNextControl());
    await item.locator('[role="tooltip"]:popover-open').waitFor({ state: "detached" });
    assert.ok(await onNextControl());
  });
}

test("tap selects a row and toggles help in a compact window", async t => {
  const { frame } = await desktop(t, { hasTouch: true, viewport: { width: 585, height: 820 } });
  const picker = frame.getByRole("combobox").first();
  await picker.tap();
  await frame.getByRole("option", { name: "Every 30 minutes" }).tap();
  assert.equal(await picker.innerText(), "Every 30 minutes");
  const button = frame.locator("[data-setting=setappBackgroundUpdates]").getByRole("button");
  await button.tap();
  const tip = frame.getByRole("tooltip");
  await tip.waitFor();
  const box = await tip.boundingBox();
  const stage = await frame.page().locator(".pd-workspace").boundingBox();
  assert.ok(box.x >= stage.x && box.x + box.width <= stage.x + stage.width);
  await button.tap();
  assert.ok(await tip.isHidden());
});

test("a dismissing menu yields the pointer and cannot close a subsequent opening", async t => {
  const { page, frame } = await desktop(t, { reducedMotion: "no-preference" });
  const picker = frame.getByRole("combobox").first();
  await picker.click();
  const menu = frame.getByRole("listbox", { name: "Check for updates" });
  const selected = menu.getByRole("option", { selected: true });
  assert.equal(await picker.getAttribute("aria-activedescendant"), await selected.getAttribute("id"));
  await page.mouse.move(1, 1);
  await page.waitForFunction(() => !document.querySelector(".dg-picker-menu [data-active]"));
  await picker.press("Escape");
  assert.ok(await menu.isHidden());
  assert.equal(await picker.evaluate(el => getComputedStyle(el).outlineStyle), "none");
  const field = await picker.boundingBox();
  await page.mouse.click(field.x + field.width / 2, field.y + field.height / 2);
  await page.waitForTimeout(300);
  assert.ok(await menu.isVisible());
  await picker.press("Escape");
  await frame.locator(".dg-picker-menu:popover-open").waitFor({ state: "detached" });
});

test("information floats above the icon without resizing the form or toggling its checkbox", async t => {
  const { frame, page } = await desktop(t);
  const item = frame.locator("[data-setting=setappBackgroundUpdates]");
  const button = item.getByRole("button");
  const tip = frame.getByRole("tooltip");
  const body = frame.locator(".dg-body");
  await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const before = await item.boundingBox();
  const position = await body.evaluate(el => [el.scrollHeight, el.scrollTop]);
  await button.hover();
  await tip.waitFor();
  assert.match(await tip.innerText(), /Setapp keeps running/);
  assert.ok((await tip.boundingBox()).y + (await tip.boundingBox()).height < (await button.boundingBox()).y);
  await button.click();
  await page.mouse.move(1, 1);
  await page.waitForTimeout(300);
  assert.ok(await tip.isVisible());
  assert.deepEqual(await item.boundingBox(), before);
  assert.deepEqual(await body.evaluate(el => [el.scrollHeight, el.scrollTop]), position);
  assert.ok(await item.getByRole("checkbox").isChecked());
  await page.keyboard.press("Escape");
  assert.ok(await tip.isHidden());
  assert.ok(await button.evaluate(node => document.activeElement === node));
  await button.click();
  await tip.waitFor();
  await body.evaluate(el => { el.scrollTop = 0; });
  await tip.waitFor({ state: "hidden" });
});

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
  assert.equal(await frequency.innerText(), "Every 6 hours");
  await frequency.click();
  assert.equal(await field("checkFrequency").getByRole("option").count(), 6);
  await frequency.press("Escape");
  assert.match(await footer.innerText(), /Homebrew/);
  await choose(frequency, "Every 5 minutes");
  assert.match(await footer.innerText(), /60\/hour/);
  await choose(frequency, "Every 30 minutes");
  assert.doesNotMatch(await footer.innerText(), /60\/hour/);
  await choose(frequency, "Only when I check");
  assert.doesNotMatch(await footer.innerText(), /Homebrew|Command-line tools/);
  await field("hideDockIcon").getByRole("checkbox").uncheck();
  assert.equal(await frame.locator(".dg-form-group").first().locator(".dg-form-footer").count(), 0);
  await field("appRuntimeTags").getByRole("checkbox").uncheck();
  assert.equal(await picker("appStoreUpdates").innerText(), "Full download");
  await picker("appStoreUpdates").click();
  assert.equal(await field("appStoreUpdates").getByRole("option").count(), 1);
  await picker("appStoreUpdates").press("Escape");
  assert.equal(await picker("selfUpdatingApps").innerText(), "Always replace");
  await choose(picker("selfUpdatingApps"), "Defer while running");
  assert.match(await field("selfUpdatingApps").innerText(), /Nothing touches/);
  assert.equal(await picker("testFlightDetection").innerText(), "Off");
  await choose(picker("testFlightDetection"), "Keep it fresh");
  assert.match(await field("testFlightDetection").innerText(), /once an hour/);
  await field("brewFallback").getByRole("button").click();
  await frame.getByRole("tooltip").waitFor();
  await button("Close Settings").click();
  assert.equal(await menu.locator(".pd-badge").count(), 0);
  await menu.click();
  assert.equal(await page.locator(".pd-mark:visible").count(), 0);
  await gear.click();
  assert.equal(await frequency.innerText(), "Only when I check");
  assert.equal(await picker("testFlightDetection").innerText(), "Keep it fresh");
  assert.ok(await frame.getByRole("tooltip").isHidden());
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

test("releasing Control before the mouse cannot activate a background picker", async t => {
  const { page, frame, menu } = await desktop(t);
  const picker = frame.getByRole("combobox").first();
  await menu.click();
  const search = page.locator(".pd-search input");
  await search.focus();
  // The foreground menu covers the right side of the field.
  const position = { x: 8, y: 12 };
  await picker.hover({ position });
  await page.keyboard.down("Control");
  await page.mouse.down();
  await page.keyboard.up("Control");
  await page.mouse.up();
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  assert.ok(await search.evaluate(el => document.activeElement === el));
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
  await picker.click({ position });
  assert.equal(await menu.getAttribute("aria-expanded"), "false");
  assert.equal(await picker.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await picker.innerText(), "Every 6 hours");
});

test("closing before a search reveal cancels the scroll and highlight", async t => {
  const { frame, page, search, button, menu, gear } = await desktop(t, { reducedMotion: "no-preference" });
  const body = frame.locator(".dg-body");
  const frequency = frame.getByRole("combobox", { name: "Check for updates" });
  await choose(frequency, "Once a day");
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
  assert.equal(await frequency.innerText(), "Once a day");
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
