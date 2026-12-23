import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { demoPage } from "./demo-browser.mjs";

async function desktop(t, options = {}, { path = "/", settings = "Settings" } = {}) {
  const { page, menu } = await demoPage(t, options, path);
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

test("the settings backdrop leaves the wallpaper outside the rounded corners untouched", async t => {
  const { page, frame, button } = await desktop(t, { colorScheme: "dark", deviceScaleFactor: 2 });
  // Compare the same pixels with each blur switched off. Keep the frame's
  // own shadow in both captures so a natural shadow cannot fail this test.
  async function check(edge, layer) {
    const { x, y, width } = await frame.boundingBox();
    // Include some of the window in the capture or Chromium can cull
    // the entire filter when rasterizing a clip outside the curve.
    const clip = { x: edge === "left" ? x : x + width - 24, y: Math.ceil(y), width: 24, height: 24 };
    assert.match(await frame.locator(layer).evaluate(node => getComputedStyle(node).backdropFilter), /blur\(/);
    const before = await page.screenshot({ clip });
    const rule = await page.addStyleTag({ content: `.pd-settings ${layer} { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }` });
    const after = await page.screenshot({ clip });
    await rule.evaluate(node => node.remove());
    const delta = await page.evaluate(async ({ edge, images }) => {
      const [a, b] = await Promise.all(images.map(async bytes => {
        const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(edge === "left" ? 0 : image.width - 4, 0, 4, 4).data;
      }));
      return Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    }, { edge, images: [Array.from(before), Array.from(after)] });
    assert.ok(delta <= 4, `${layer} changed the ${edge} corner by ${delta} color levels`);
  }
  await check("right", ".dg-toolbar");
  await button("Hide sidebar").click();
  await check("left", ".dg-toolbar");
  // Hold the sidebar near the end of its slide, narrower than one corner.
  await frame.locator(".dg-frame").evaluate(el => el.style.setProperty("--dg-open", ".02"));
  await check("left", ".dg-sidebar");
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
  assert.match(await frame.locator("[data-setting=skip-lumen][data-revealed]").innerText(), /Lumen 2\.0/);
  await search.fill("No such setting".repeat(25));
  await frame.getByRole("status").waitFor();
  await search.press("Escape");
  assert.equal(await rows.count(), 13);
  await search.fill("token");
  await frame.locator(".dg-sidebar").getByRole("button", { name: "Clear" }).click();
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

test("a row submenu stays beside its owner on a scrolled page and shares the saved app choice", async t => {
  const { page, menu, gear, frame } = await desktop(t);
  await page.locator(".pd-desktop").evaluate(el => el.scrollIntoView({ block: "center" }));
  await menu.click();
  const row = page.locator(".pd-row").filter({ hasText: "Bruno" });
  await row.click({ button: "right" });
  const parent = page.getByRole("menuitem", { name: "Automatic Updates", exact: true });
  await parent.hover();
  const level = page.getByRole("menu", { name: "Automatic Updates", exact: true });
  await level.waitFor();
  const r = await parent.boundingBox(), sub = await level.boundingBox(), bounds = await page.locator(".pd-desktop").boundingBox();
  assert.ok(sub.y <= r.y && sub.y + sub.height >= r.y + r.height);
  assert.ok(sub.x >= bounds.x && sub.x + sub.width <= bounds.x + bounds.width);
  await level.getByRole("menuitemcheckbox", { name: "Never" }).click();
  await row.press("Shift+F10");
  await page.keyboard.press("a");
  await page.keyboard.press("ArrowRight");
  assert.ok(await level.getByRole("menuitemcheckbox", { name: "Never" }).isChecked());
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("menu").count(), 1);
  await page.keyboard.press("Escape");
  assert.ok(await row.evaluate(node => node === document.activeElement));
  await gear.click();
  await frame.getByRole("option", { name: "Automatic Updates", exact: true }).click();
  await frame.getByRole("checkbox", { name: "Automatically update apps" }).check();
  const picker = frame.getByRole("combobox", { name: "Automatic updates for Bruno" });
  assert.equal(await picker.innerText(), "Never");
});

test("the board edits a draft, cancels one layer at a time and applies a multi-selection", async t => {
  const { page, frame, button } = await desktop(t, { colorScheme: "dark" });
  await frame.getByRole("option", { name: "Automatic Updates", exact: true }).click();
  const enable = frame.getByRole("checkbox", { name: "Automatically update apps" });
  await enable.check();
  await button("Turn On Backups").click();
  await frame.getByRole("checkbox", { name: "Also update running apps you allow" }).check();
  const sheet = frame.getByRole("dialog");
  const bruno = sheet.getByRole("button", { name: "Bruno", exact: true });
  const never = sheet.locator('[data-mode="Never"]');
  await bruno.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Move to Never" }).waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await sheet.isVisible());
  await bruno.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Move to Never" }).click();
  assert.ok(await never.getByRole("button", { name: "Bruno", exact: true }).isVisible());
  await page.keyboard.press("Escape");
  const launch = button("Choose with Suggestions…");
  await launch.click();
  assert.equal(await never.getByRole("button", { name: "Bruno", exact: true }).count(), 0);
  await bruno.click();
  await sheet.getByRole("button", { name: "Bitwarden", exact: true }).click({ modifiers: ["Meta"] });
  await bruno.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Move to Never" }).click();
  assert.equal(await never.locator(".pd-tile").count(), 2);
  await sheet.getByRole("button", { name: "Apply" }).click();
  assert.ok(await launch.evaluate(node => node === document.activeElement));
  for (const app of ["Bruno", "Bitwarden"]) {
    assert.equal(await frame.getByRole("combobox", { name: "Automatic updates for " + app }).innerText(), "Never");
  }
  await frame.getByRole("option", { name: "Backups", exact: true }).click();
  assert.ok(await frame.getByRole("checkbox", { name: "Keep a backup of the previous version" }).isChecked());
});

test("backup destination confirmation rolls back on Escape and cleanup keeps unselected copies", async t => {
  const { page, frame, button } = await desktop(t);
  await frame.getByRole("option", { name: "Backups", exact: true }).click();
  const disk = frame.getByRole("button", { name: /^Backup disk/ });
  await disk.click();
  const alert = frame.getByRole("alertdialog");
  assert.match(await alert.innerText(), /2 backups on this Mac, 270 MB/);
  await page.keyboard.press("Escape");
  assert.equal(await disk.getAttribute("aria-pressed"), "false");
  assert.ok(await disk.evaluate(node => node === document.activeElement));
  await disk.click();
  await button("Leave Them on This Mac").click();
  assert.equal(await disk.getAttribute("aria-pressed"), "true");
  await button("Copy Now").click();
  assert.match(await disk.innerText(), /270 MB/);
  await button("Clean Up…").click();
  const sheet = frame.getByRole("dialog");
  await button("Deselect All").click();
  assert.ok(await button("Delete").isDisabled());
  await sheet.getByRole("checkbox", { name: /Maccy/ }).check();
  await button("Delete 1 (22 MB)").click();
  assert.match(await disk.innerText(), /248 MB/);
  await button("Clean Up…").click();
  assert.equal(await sheet.getByRole("checkbox").count(), 1);
  await button("Cancel").click();
});

test("dragging on the suggestions board supports cancellation, help disclosure and keyboard return", async t => {
  const { page, frame, button } = await desktop(t, { reducedMotion: "no-preference" });
  await frame.getByRole("option", { name: "Automatic Updates", exact: true }).click();
  await frame.getByRole("checkbox", { name: "Automatically update apps" }).check();
  await button("Choose with Suggestions…").click();
  const board = frame.getByRole("dialog", { name: "Choose apps that may be quit for an update" });
  const info = board.getByRole("button", { name: "Why this category? — Bruno" });
  await info.click();
  const details = board.getByRole("dialog", { name: "Why this category? — Bruno" });
  await details.locator("summary").click();
  assert.ok(await details.getByText("Restart behavior hasn’t been verified for this setup.").isVisible());
  await page.keyboard.press("Escape");
  assert.ok(await info.evaluate(node => node === document.activeElement));
  const tile = board.getByRole("button", { name: "Bruno", exact: true });
  const never = board.locator('[data-mode="Never"]');
  const start = await tile.boundingBox(), target = await never.boundingBox();
  for (const cancel of [true, false]) {
    await page.mouse.move(start.x + 10, start.y + 8);
    await page.mouse.down();
    await page.mouse.move(target.x + 50, target.y + 70, { steps: 5 });
    await board.locator(".pd-floating").waitFor();
    if (cancel) await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal(await never.locator(".pd-tile").count(), cancel ? 0 : 1);
    assert.equal(await board.locator(".pd-floating").count(), 0);
  }
  assert.ok(await tile.evaluate(el => el === document.activeElement));
  await page.keyboard.press("Escape");
  await board.waitFor({ state: "hidden" });
  assert.ok(await button("Choose with Suggestions…").evaluate(el => el === document.activeElement));
});

test("switching to the static phone figure releases the modal and keeps the page usable", async t => {
  const { page, frame } = await desktop(t);
  await frame.getByRole("option", { name: "Backups", exact: true }).click();
  await frame.locator(".pd-disk").nth(1).click();
  await page.getByRole("alertdialog").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".menu-bar-shot .shot-narrow").waitFor();
  await page.locator("dialog:modal").waitFor({ state: "detached" });
  const primary = page.locator(".cta .button").first();
  await primary.focus();
  assert.ok(await primary.evaluate(node => node === document.activeElement));
  await page.setViewportSize({ width: 1440, height: 960 });
  assert.equal(await frame.locator(".pd-disk").first().getAttribute("aria-pressed"), "true");
  assert.equal(await frame.getByRole("alertdialog").count(), 0);
});

test("the folder chooser hands its original focus target to the move confirmation", async t => {
  const { page, frame, button } = await desktop(t, { reducedMotion: "no-preference" });
  await frame.getByRole("option", { name: "Backups", exact: true }).click();
  const launcher = button("Choose another folder…");
  await launcher.click();
  await button("Use This Folder").click();
  await frame.getByRole("alertdialog").waitFor();
  await frame.getByRole("dialog").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await frame.getByRole("alertdialog").waitFor({ state: "hidden" });
  assert.ok(await launcher.evaluate(node => node === document.activeElement));
});

test("Update All leaves the app being rechecked out of the batch", async t => {
  const { page, menu } = await desktop(t);
  await menu.click();
  const row = page.locator(".pd-row").filter({ hasText: "Bruno" });
  await row.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Check Again" }).click();
  await page.getByRole("button", { name: "Update All", exact: true }).click();
  await row.getByRole("button", { name: "Update", exact: true }).waitFor({ timeout: 3500 });
  assert.ok(await page.getByRole("button", { name: "Cancel All" }).isVisible());
});

test("dropping a mixed selection into the source column moves the other selected tile", async t => {
  const { page, frame, button } = await desktop(t);
  await frame.getByRole("option", { name: "Automatic Updates", exact: true }).click();
  await frame.getByRole("checkbox", { name: "Automatically update apps" }).check();
  await button("Choose with Suggestions…").click();
  const board = frame.getByRole("dialog");
  const bruno = board.getByRole("button", { name: "Bruno", exact: true });
  await bruno.click();
  await board.getByRole("button", { name: "Maccy", exact: true }).click({ modifiers: ["Meta"] });
  const before = await bruno.boundingBox();
  await page.mouse.move(before.x + 8, before.y + 6);
  await page.mouse.down();
  await page.mouse.move(before.x + 45, before.y + 52, { steps: 5 });
  await page.mouse.up();
  const source = board.locator('[data-mode="Only When Not Running"]');
  assert.equal(await source.getByRole("button", { name: "Maccy", exact: true }).count(), 1);
  await source.getByRole("button", { name: "Why this category? — Bruno" }).click();
  assert.match(await board.getByRole("dialog", { name: "Why this category? — Bruno" }).innerText(), /Default setting/);
});

test("menus in a detached sheet remain usable with and without browser popovers", async t => {
  const { page, frame, button } = await desktop(t);
  await frame.getByRole("option", { name: "Automatic Updates", exact: true }).click();
  await frame.getByRole("checkbox", { name: "Automatically update apps" }).check();
  await button("Choose with Suggestions…").click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const sheet = frame.getByRole("dialog");
  const tile = sheet.getByRole("button", { name: "Bruno", exact: true });
  for (const fallback of [false, true]) {
    if (fallback) {
      await page.evaluate(() => { delete HTMLElement.prototype.showPopover; });
      await sheet.evaluate(el => { el.style.transform = "scale(.92) translateY(10px)"; });
    }
    await tile.click({ button: "right" });
    const menu = sheet.getByRole("menu");
    const bounds = await menu.boundingBox(), owner = await tile.boundingBox();
    assert.ok(bounds.height >= 50 && Math.abs(bounds.y - owner.y - owner.height / 2) < 3, JSON.stringify({ fallback, bounds, owner }));
    if (fallback) {
      // A fixed portal returns to viewport coordinates after a sheet's
      // transform transition. The context menu belongs at the click.
      await sheet.evaluate(async el => {
        el.style.transition = "transform 120ms";
        el.style.removeProperty("transform");
        await Promise.all(el.getAnimations().map(a => a.finished));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const settled = await menu.boundingBox();
      assert.ok(Math.abs(settled.y - bounds.y) < 3 && Math.abs(settled.x - bounds.x) < 3, JSON.stringify({ bounds, settled }));
    }
    await page.keyboard.press("Escape");
  }
});

test("deleting the last example backup returns focus to a usable Clean Up button", async t => {
  const { frame, button } = await desktop(t);
  await frame.getByRole("option", { name: "Backups", exact: true }).click();
  const launch = button("Clean Up…");
  await launch.click();
  await button("Delete 2 (270 MB)").click();
  assert.ok(await launch.evaluate(node => node === document.activeElement));
  await launch.click();
  assert.equal(await frame.getByRole("status").innerText(), "No backups to delete");
});

const openPage = (frame, name) => frame.locator(".dg-sidebar").getByRole("option", { name, exact: true }).click();
const caption = (frame, name) => frame.getByRole("button", { name, exact: true });

test("every catalog result reveals the corresponding row below the toolbar", async t => {
  const { frame, search } = await desktop(t);
  const strings = JSON.parse(readFileSync(new URL("../content/settings-strings.json", import.meta.url))).en;
  for (const [key, text] of Object.entries(strings)) {
    if (!key.startsWith("field.")) continue;
    const title = typeof text === "string" ? text : text.other.replace("{n}", "12");
    await search.fill(title);
    await frame.locator(".dg-sidebar").getByRole("group", { name: "Settings", exact: true }).getByTitle(title, { exact: true }).click();
    const row = frame.locator(`[data-setting="${key.slice(6)}"][data-revealed]`);
    await row.waitFor();
    assert.equal(await search.inputValue(), title);
    assert.ok(await row.evaluate(el => {
      const target = el.getBoundingClientRect();
      const body = el.closest(".dg-body");
      const center = target.top + target.height / 2;
      return center > body.previousElementSibling.getBoundingClientRect().bottom && center < body.getBoundingClientRect().bottom;
    }), title);
  }
});

test("notifications change only the relevant badge contributions across page changes", async t => {
  const { frame, menu } = await desktop(t);
  const badge = async () => Number((await menu.getAttribute("aria-label")).split(" · ")[1]);
  const initial = await badge();
  await openPage(frame, "Notifications");
  const toggle = name => frame.getByRole("checkbox", { name });
  await toggle("Apps").uncheck();
  assert.equal(await badge(), initial);
  await toggle("Homebrew packages").uncheck();
  const remaining = await badge();
  assert.ok(remaining > 0 && remaining < initial);
  await toggle("Command-line tools").uncheck();
  assert.ok(await badge() < remaining);
  await openPage(frame, "General");
  await openPage(frame, "Notifications");
  assert.equal(await frame.getByRole("checkbox", { checked: true }).count(), 0);
  await toggle("Homebrew packages").check();
  await toggle("Command-line tools").check();
  assert.equal(await badge(), initial);
});

test("storage measures local backups, clears just the caches, and deep links clear a stale query", async t => {
  const { frame, page, button, search } = await desktop(t);
  await openPage(frame, "Storage");
  const size = async () => parseFloat(await frame.locator(".pd-size").innerText());
  const total = await size();
  await button("Refresh").click();
  await button("Refreshed").waitFor();
  await button("Clear Caches").click();
  const cleared = await size();
  assert.equal(total - cleared, 150);
  assert.ok(await button("Clear Caches").isDisabled());
  await search.fill("cache");
  await button("Manage…").click();
  assert.equal(await search.inputValue(), "");
  assert.equal(await frame.locator(".dg-toolbar").innerText(), "Backups");
  await frame.locator(".pd-disk").nth(1).click();
  await button("Copy Them Over").click();
  await openPage(frame, "Storage");
  assert.equal(Math.round(cleared - await size()), 270);
  assert.ok(await button("Clear Caches").isDisabled());
  await button("Show in Finder — History and network log").click();
  await frame.getByRole("dialog").getByText(/Library/).waitFor();
  await page.keyboard.press("Escape");
});

test("folder chooser cancels cleanly and protects built-in and duplicate locations", async t => {
  const { frame, page, button } = await desktop(t);
  await openPage(frame, "Folders");
  const add = button("Add Folder…");
  await add.click();
  await button("~/Tools").click();
  await page.keyboard.press("Escape");
  assert.equal(await button("Remove").count(), 0);
  for (const path of ["/Applications", "~/Tools", "~/Tools"]) {
    await add.click();
    await button(path).click();
    await button("Add").click();
  }
  assert.equal(await frame.getByRole("status").innerText(), "That folder is already covered.");
  await openPage(frame, "Updates");
  await openPage(frame, "Folders");
  assert.equal(await button("Remove").count(), 1);
  await button("Remove").click();
  assert.equal(await frame.locator("[data-setting=builtInFolders]").innerText(), "/Applications");
});

test("software update channel, conditional help and a local report preview", async t => {
  const { frame, button, page } = await desktop(t, { colorScheme: "dark" });
  await openPage(frame, "Updates");
  await button("Check for Updates…").click();
  await frame.getByRole("status").filter({ hasText: "Up to date" }).waitFor();
  await frame.getByRole("combobox").click();
  await frame.getByRole("option", { name: "Beta", exact: true }).click();
  assert.match(await frame.locator("[data-setting=releaseChannel]").innerText(), /still being tested/);
  await frame.getByRole("checkbox").uncheck();
  await button("Open GitHub…").click();
  assert.match(await frame.getByRole("dialog").innerText(), /0.5.50 \(182\) · Beta/);
  await page.keyboard.press("Escape");
  await openPage(frame, "General");
  await openPage(frame, "Updates");
  assert.equal(await frame.getByRole("combobox").innerText(), "Beta");
  assert.equal(await frame.getByRole("checkbox").isChecked(), false);
});

test("sample credentials are read-only, cancellable and reflected on General", async t => {
  const { frame, button } = await desktop(t);
  await frame.getByRole("combobox").first().click();
  await frame.getByRole("option", { name: "Every 5 minutes" }).click();
  const caution = frame.locator(".rate-caution");
  await caution.waitFor();
  await openPage(frame, "GitHub");
  await frame.locator("[data-setting=githubCLI] input").uncheck();
  const field = frame.getByRole("textbox", { name: "Paste token" });
  assert.ok(await field.evaluate(input => input.readOnly));
  assert.ok(await button("Verify & Save").isDisabled());
  await button("Use sample").click();
  await button("Show token").click();
  assert.equal(await field.inputValue(), "DEMO-GITHUB");
  await button("Verify & Save").click();
  await button("Change").click();
  await button("Cancel").click();
  assert.equal(await frame.getByRole("meter").count(), 2);
  await openPage(frame, "General");
  assert.equal(await caution.count(), 0);
  await openPage(frame, "GitHub");
  assert.equal(await frame.locator("[data-setting=githubCLI] input").isChecked(), false);
  await button("Remove").click();
  await openPage(frame, "General");
  await caution.waitFor();
  await openPage(frame, "Alcove");
  await button("Use sample").click();
  await frame.locator("summary").click();
  await frame.locator("details").getByRole("button", { name: "Use sample" }).click();
  await button("Save key + instance ID").click();
  await button("Change").click();
  await button("Cancel").click();
  await button("Remove").click();
  assert.ok(await button("Save").isDisabled());
});

test("Xcode jobs survive navigation, can cancel and stop on sign-out", async t => {
  const { frame, button, page } = await desktop(t);
  await openPage(frame, "Xcode");
  await frame.locator("[data-setting=renewAppleSession] input").uncheck();
  await button("Sign In & Install").first().click();
  await button("Use sample").click();
  await button("Cancel download").click();
  await button("Install").first().waitFor();
  await frame.getByRole("radio", { name: "Releases" }).click();
  await button("Download Xcode 27.3").click();
  await frame.getByRole("menuitem", { name: "Download Only (.xip)" }).click();
  await frame.getByRole("progressbar").waitFor();
  await openPage(frame, "Folders");
  await openPage(frame, "Xcode");
  assert.equal(await frame.locator("[data-setting=renewAppleSession] input").isChecked(), false);
  await frame.getByRole("radio", { name: "Releases" }).click();
  await button("Show in Finder").click();
  assert.match(await frame.getByRole("dialog").innerText(), /Xcode-27.3.xip/);
  await page.keyboard.press("Escape");
  await button("Install").first().click();
  await button("Sign Out and Clear…").click();
  await page.keyboard.press("Escape");
  assert.ok(await button("Cancel download").isVisible());
  await button("Sign Out and Clear…").click();
  await button("Sign Out and Clear").click();
  await button("Sign In…").waitFor();
  assert.equal(await frame.getByRole("progressbar").count(), 0);
  assert.ok(await button("Sign In…").evaluate(el => el === document.activeElement));
  await button("Refresh the list").click();
  await frame.getByText("Loading versions…").waitFor();
  await frame.getByText("Loading versions…").waitFor({ state: "hidden" });
  assert.equal(await button("Open").count(), 1);
  await frame.locator(".pd-version").filter({ hasText: ".xip" }).locator(".dg-info").click();
  const help = frame.getByRole("tooltip");
  assert.match(await help.innerText(), /Opening the archive/);
  assert.doesNotMatch(await help.innerText(), /\*\*/);
  await page.keyboard.press("Escape");
  await openPage(frame, "Ignored");
  assert.doesNotMatch(await frame.locator(".settings-page").innerText(), /Xcode-/);
});

test("remote host drafts, test results and nested confirmations stay local to the right destination", async t => {
  const { frame, button, page } = await desktop(t, { colorScheme: "dark", reducedMotion: "no-preference" });
  await openPage(frame, "Remote Hosts");
  const add = button("Add Host…");
  const sheet = frame.locator("dialog.dg-sheet:not(.dg-alert)[open]");
  const host = sheet.getByRole("textbox", { name: "Host", exact: true });
  const port = sheet.getByRole("textbox", { name: "Port" });
  await add.click();
  assert.ok(await button("Add Host").isDisabled());
  await button("SSH Config").click();
  await frame.getByRole("menuitem", { name: "studio.example" }).click();
  await port.fill("65536");
  assert.ok(await button("Test Connection").isDisabled());
  await port.fill("2200");
  await sheet.getByRole("textbox", { name: "Name" }).fill("Studio");
  await button("Choose…").click();
  await sheet.getByRole("checkbox").uncheck();
  await button("Test Connection").click();
  await button("Install Remote CLI").click();
  const alert = frame.getByRole("alertdialog");
  await alert.waitFor();
  await page.keyboard.press("Escape");
  await alert.waitFor({ state: "hidden" });
  assert.equal(await host.inputValue(), "studio.example");
  await button("Install Remote CLI").click();
  await caption(alert, "Install Remote CLI").click();
  await alert.waitFor({ state: "hidden" });
  await sheet.getByText(/· Verified/).waitFor();
  assert.ok(await button("Test Connection").evaluate(el => el === document.activeElement));
  await host.fill("other.example");
  await sheet.getByText("CLI not checked", { exact: true }).waitFor();
  await host.fill("studio.example");
  await button("Test Connection").click();
  await sheet.getByText(/· Verified/).waitFor();
  await button("Add Host").click();
  await sheet.waitFor({ state: "hidden" });
  await openPage(frame, "Notifications");
  await openPage(frame, "Remote Hosts");
  const row = frame.locator(".pd-host-row");
  assert.match(await row.innerText(), /studio.example:2200/);
  assert.match(await row.innerText(), /Manual checks only/);
  await add.click();
  await host.fill("studio.example");
  await port.fill("2200");
  assert.ok(await button("Add Host").isDisabled());
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
  await row.click();
  await button("Remove Host…").click();
  await alert.getByRole("checkbox").check();
  await caption(alert, "Remove Host").click();
  await sheet.waitFor({ state: "hidden" });
  assert.equal(await row.count(), 0);
  assert.ok(await add.evaluate(el => el === document.activeElement));
});

test("cancelling a connection test and reopening never revives its draft", async t => {
  const { frame, page, button } = await desktop(t);
  await openPage(frame, "Remote Hosts");
  await button("Add Host…").click();
  const host = frame.getByRole("textbox", { name: "Host", exact: true });
  await host.fill("workshop.example");
  await button("Test Connection").click();
  await page.keyboard.press("Escape");
  await button("Add Host…").click();
  assert.equal(await host.inputValue(), "");
  await host.fill("studio.example");
  await page.waitForTimeout(650);
  assert.equal(await host.inputValue(), "studio.example");
  assert.equal(await button("SSH Security").count(), 0);
  await button("Add Host").click();
  assert.match(await frame.locator(".pd-host-row").innerText(), /CLI not checked/);
});

test("ignored and skipped entries are separate search results that disappear as each rule is removed", async t => {
  const { frame, search } = await desktop(t);
  const hits = frame.locator(".dg-sidebar").getByRole("option");
  await search.fill("Lumen");
  await hits.first().click();
  await frame.locator("[data-setting=ignore-lumen][data-revealed]").waitFor();
  await caption(frame, "Unignore").click();
  assert.equal(await hits.count(), 1);
  await hits.first().click();
  await frame.locator("[data-setting=skip-lumen][data-revealed]").waitFor();
  await frame.locator("[data-setting=skip-lumen] button").click();
  assert.equal(await hits.count(), 0);
  await search.fill("Orbit");
  await hits.first().click();
  await frame.locator("[data-setting=recipe-orbit][data-revealed]").waitFor();
  await search.press("Escape");
  await openPage(frame, "Ignored");
  await frame.getByText("No skipped versions.").waitFor();
});

test("diagnostics uses simulated permissions and restores persistent options across relaunch", async t => {
  const { frame, button, page } = await desktop(t);
  await openPage(frame, "Diagnostics");
  const panel = frame.locator("[data-setting=fullDiskAccess]");
  await caption(panel, "Grant…").click();
  await page.keyboard.press("Escape");
  await caption(panel, "Grant…").click();
  await caption(frame.getByRole("alertdialog"), "Grant…").click();
  await panel.getByText("Granted").waitFor();
  await button("Restart Helper…").click();
  assert.ok(await button("Check").isDisabled());
  await frame.getByText("Responding — App Store updates will work").waitFor();
  await button("Run Setup Again…").click();
  const sheet = frame.getByRole("dialog");
  await sheet.getByRole("checkbox", { name: "App Store helper" }).uncheck();
  await caption(sheet, "Close").click();
  await button("Enable…").click();
  await caption(frame.getByRole("alertdialog"), "Enable…").click();
  await frame.locator("[data-setting=recentFailures] input").uncheck();
  await button("Relaunch DuoUpdater").click();
  await caption(frame.getByRole("alertdialog"), "Relaunch DuoUpdater").click();
  assert.equal(await frame.locator(".dg-toolbar").innerText(), "General");
  await openPage(frame, "Diagnostics");
  assert.equal(await frame.locator("[data-setting=recentFailures] input").isChecked(), false);
  await panel.getByText("Granted").waitFor();
});

test("older Xcode stays disclosed after cancellation and only a finished install adds an ignore rule", async t => {
  const { frame, button } = await desktop(t);
  await openPage(frame, "Xcode");
  await button("Sign In…").click();
  await button("Use sample").click();
  await frame.getByRole("radio", { name: "Releases" }).click();
  const older = frame.locator("details").filter({ hasText: "26.6" });
  await older.locator("summary").click();
  const install = caption(older, "Install").first();
  await install.click();
  await button("Cancel download").press("Enter");
  assert.equal(await older.evaluate(el => el.open), true);
  assert.ok(await install.evaluate(el => el === document.activeElement));
  await install.press("Enter");
  await caption(older, "Open").waitFor({ timeout: 11000 });
  assert.ok(await caption(older, "Open").evaluate(el => el === document.activeElement));
  await openPage(frame, "Ignored");
  const copy = frame.locator(".dg-form-row").filter({ hasText: "Xcode-26.6" });
  assert.equal(await copy.count(), 1);
  assert.doesNotMatch(await copy.innerText(), /Not installed/);
  await caption(copy, "Unignore").click();
  await openPage(frame, "Xcode");
  await frame.getByRole("radio", { name: "Releases" }).click();
  await older.locator("summary").click();
  assert.match(await older.innerText(), /Already installed as Xcode-26.6/);
});

test("saved host results survive Cancel while ambiguous logins and duplicate ports are blocked", async t => {
  const { frame, page, button } = await desktop(t);
  await openPage(frame, "Remote Hosts");
  const field = name => frame.getByRole("textbox", { name, exact: true });
  await button("Add Host…").click();
  await field("Host").fill("demo@studio.example");
  await field("User").fill("sample");
  assert.ok(await button("Test Connection").isDisabled());
  assert.ok(await button("Add Host").isDisabled());
  await field("User").fill("");
  await field("Port").fill("022");
  await button("Add Host").click();
  const row = frame.locator(".pd-host-row");
  assert.match(await row.innerText(), /demo@studio.example:22/);
  await row.click();
  await button("Test Connection").click();
  await button("Install Remote CLI").waitFor();
  await page.keyboard.press("Escape");
  assert.match(await row.innerText(), /Linux CLI is missing/);
  await row.click();
  await button("Install Remote CLI").click();
  await caption(frame.getByRole("alertdialog"), "Install Remote CLI").click();
  await page.keyboard.press("Escape");
  assert.match(await row.innerText(), /Verified/);
  await row.click();
  await field("Host").fill("workshop.example");
  await frame.getByText("CLI not checked").waitFor();
  await field("Host").fill("studio.example");
  await caption(frame.getByRole("dialog"), "Save").click();
  assert.match(await row.innerText(), /Verified/);
  await button("Add Host…").click();
  await field("Host").fill("studio.example");
  await field("User").fill("demo");
  await field("Port").fill("22");
  assert.ok(await button("Add Host").isDisabled());
  await field("Host").fill("ssh://studio.example");
  assert.ok(await button("Add Host").isDisabled());
  await field("User").fill("");
  await field("Port").fill("");
  await button("Add Host").click();
  assert.equal(await row.count(), 2);
});

test("keyboard focus follows account editor replacements and the diagnostics relaunch", async t => {
  const { frame, button } = await desktop(t, { reducedMotion: "no-preference" });
  for (const [name, save] of [["GitHub", "Verify & Save"], ["Alcove", "Save"]]) {
    await openPage(frame, name);
    const fillSample = button("Use sample").first();
    await fillSample.click();
    await button(save).press("Enter");
    assert.ok(await button("Change").evaluate(el => el === document.activeElement));
    await button("Change").press("Enter");
    assert.ok(await fillSample.evaluate(el => el === document.activeElement));
    await button("Cancel").press("Enter");
    assert.ok(await button("Change").evaluate(el => el === document.activeElement));
    await button("Remove").press("Enter");
    assert.ok(await fillSample.evaluate(el => el === document.activeElement));
  }
  await openPage(frame, "Diagnostics");
  await button("Relaunch DuoUpdater").press("Enter");
  await caption(frame.getByRole("alertdialog"), "Relaunch DuoUpdater").press("Enter");
  await frame.locator("[data-setting=launchAtLogin]").waitFor();
  assert.ok(await button("Hide sidebar").evaluate(el => el === document.activeElement));
});

test("host verification distinguishes an IPv6 address from a port and requires an SSH hostname", async t => {
  const { frame, page, button } = await desktop(t);
  await openPage(frame, "Remote Hosts");
  const field = name => frame.getByRole("textbox", { name, exact: true });
  const sheet = frame.getByRole("dialog");
  await button("Add Host…").click();
  await field("Host").fill("2001:db8::1");
  await field("Port").fill("22");
  await button("Test Connection").click();
  await button("Install Remote CLI").click();
  await caption(frame.getByRole("alertdialog"), "Install Remote CLI").click();
  await button("Add Host").click();
  const row = frame.locator(".pd-host-row");
  await row.click();
  await field("Host").fill("2001:db8::1:22");
  await field("Port").fill("");
  assert.match(await sheet.innerText(), /CLI not checked/);
  await button("Test Connection").click();
  await caption(sheet, "Install Remote CLI").waitFor();
  await page.keyboard.press("Escape");
  assert.match(await row.innerText(), /\[2001:db8::1\]:22/);
  assert.match(await row.innerText(), /Verified/);
  await button("Add Host…").click();
  for (const input of ["ssh://demo@", "ssh:///folder", "ssh://", "ssh://host.example:65536", "ssh://demo@:22"]) {
    await field("Host").fill(input);
    assert.ok(await button("Test Connection").isDisabled(), input);
    assert.ok(await button("Add Host").isDisabled(), input);
  }
  await field("Host").fill("ssh://demo@[2001:db8::1]:22");
  await button("Add Host").click();
  assert.match(await row.last().innerText(), /ssh:\/\/demo@\[2001:db8::1\]:22/);
});

test("cancelling a running host check takes effect at dismissal, before the sheet finishes fading", async t => {
  const { frame, page, button } = await desktop(t, { reducedMotion: "no-preference" });
  await openPage(frame, "Remote Hosts");
  await button("Add Host…").click();
  await frame.getByRole("textbox", { name: "Host", exact: true }).fill("studio.example");
  await button("Add Host").click();
  const row = frame.locator(".pd-host-row");
  await row.click();
  // Hold the native dialog open for longer than the simulated inspection.
  await page.addStyleTag({ content: ".pd-settings dialog.dg-sheet {transition-duration: 850ms !important}" });
  await button("Test Connection").click();
  await page.keyboard.press("Escape");
  await frame.locator("dialog[open]").waitFor({ state: "hidden" });
  assert.match(await row.innerText(), /CLI not checked/);
});

test("Xcode catalog switches preserve an older job and completion leaves the foreground popover alone", async t => {
  const { frame, button, menu, page } = await desktop(t);
  await openPage(frame, "Xcode");
  await button("Sign In…").click();
  await button("Use sample").click();
  const select = name => frame.getByRole("radio", { name }).click();
  await select("Releases");
  const older = frame.locator("details").filter({ hasText: "26.6" });
  await older.locator("summary").click();
  await caption(older, "Install").first().click();
  await select("Betas & RCs");
  await select("Releases");
  assert.ok(await button("Cancel download").isVisible());
  await menu.click();
  await page.locator(".pd-title .pd-name").click();
  await caption(older, "Open").waitFor({ timeout: 11000 });
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  assert.ok(await frame.locator(".dg-frame").evaluate(el => el.hasAttribute("data-inactive")));
});

test("host aliases, SSH URLs and explicit ports share one destination", async t => {
  const { frame, button, page } = await desktop(t);
  await openPage(frame, "Remote Hosts");
  const field = name => frame.getByRole("textbox", { name, exact: true });
  async function reject(input) {
    await field("Host").fill(input);
    assert.ok(await button("Test Connection").isDisabled(), input);
    assert.ok(await button("Add Host").isDisabled(), input);
  }
  await button("Add Host…").click();
  for (const input of [
    "SSH:///folder", "Ssh://demo@:22", "sSH://", "ssh://@", "SSH://demo@", "ssh:/host", "[2001:db8::1]:",
    "studio.example:0", "fe80::1%en0", "ssh://studio.example/", "demo+test@studio.example",
  ]) {
    await reject(input);
  }
  for (const host of ["studio.example", "[2001:db8::1]"]) {
    await field("Host").fill(host);
    await field("Port").fill("22");
    await button("Test Connection").click();
    await button("Install Remote CLI").click();
    await caption(frame.getByRole("alertdialog"), "Install Remote CLI").click();
    await button("Add Host").click();
    await button("Add Host…").click();
    for (const alias of [host + ":22", host + ":022", "SSH://" + host + ":22", "ssh://" + host + ":22"]) {
      await reject(alias);
    }
    await field("Host").fill(host + ":2222");
    assert.ok(await button("Add Host").isEnabled());
    await field("Port").fill("22");
    assert.ok(await button("Add Host").isDisabled());
    await field("Port").fill("");
  }
  await field("Host").fill("SSH://demo@studio.example:022");
  await button("Add Host").click();
  const rows = frame.locator(".pd-host-row");
  assert.equal(await rows.count(), 3);
  await rows.last().click();
  assert.equal(await field("Host").inputValue(), "ssh://demo@studio.example:22");
  await page.keyboard.press("Escape");
  await button("Add Host…").click();
  await reject("demo@studio.example:22");
  await field("Host").fill("studio.example");
  await field("User").fill("demo");
  await field("Port").fill("22");
  assert.ok(await button("Add Host").isDisabled());
});

test("Xcode keeps the filename visible while the preview closes", async t => {
  const { frame, button, page } = await desktop(t, { reducedMotion: "no-preference" });
  await openPage(frame, "Xcode");
  await button("Sign In & Install").first().click();
  await button("Use sample").click();
  await button("Open").click({ timeout: 11000 });
  const dialog = frame.getByRole("dialog");
  const filename = "Xcode-27.4 beta.app";
  await dialog.getByText(filename).waitFor();
  await dialog.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  await page.addStyleTag({ content: ".pd-settings dialog.dg-sheet[data-closing] {transition-duration: 650ms !important}" });
  await page.keyboard.press("Escape");
  const closing = frame.locator("dialog[open][data-closing]");
  await closing.waitFor({ timeout: 1500 });
  assert.ok((await closing.innerText()).includes(filename));
  await closing.waitFor({ state: "hidden" });
  assert.ok(await button("Open").evaluate(el => el === document.activeElement));
});
