import assert from "node:assert/strict";
import { test } from "node:test";
import { demoPage } from "./demo-browser.mjs";

async function desktop(t, options, path) {
  const { page, menu, panel } = await demoPage(t, options, path);
  const frame = page.locator(".pd-workbench");
  const search = frame.getByRole("searchbox");
  const tab = name => frame.getByRole("tab", { name: new RegExp(name) });
  const button = name => frame.getByRole("button", { name, exact: true });
  const row = name => frame.locator(".dg-source-row").filter({ hasText: name });
  const item = name => panel.locator(".pd-row").filter({ hasText: name });
  const selected = frame.locator('.dg-source-row[aria-selected="true"]');
  const show = async name => {
    await item(name).locator(".pd-app-name").click();
    await frame.waitFor();
    await frame.locator(".wb-summary strong").filter({ hasText: name }).first().waitFor();
  };
  const open = async () => {
    await panel.getByRole("button", { name: /Open Window/ }).click();
    await frame.waitFor();
  };
  const action = async (element, name) => {
    await element.scrollIntoViewIfNeeded();
    await element.click({ button: "right" });
    await page.getByRole("menuitem", { name, exact: true }).click();
  };
  return { page, menu, panel, frame, tab, button, row, item, selected, show, open, search, action };
}

test("Open Window, drag limits, zoom, sidebar and row deep links", async t => {
  const { frame, page, open, menu, button, row, selected, show } = await desktop(t, { colorScheme: "dark" });
  await open();
  const bounds = await frame.boundingBox();
  assert.equal(bounds.width, 900);
  assert.equal(bounds.height, 600);
  const side = frame.locator(".dg-sidebar");
  assert.equal((await side.boundingBox()).width, 280);
  const split = frame.locator("[data-grip=divider]");
  async function drag(dx) {
    const box = await split.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 115);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + 115, { steps: 6 });
    await page.mouse.up();
  }
  await drag(120);
  assert.equal((await side.boundingBox()).width, 340);
  await drag(-100);
  assert.equal((await side.boundingBox()).width, 260);
  await frame.locator(".dg-toolbar").dblclick();
  assert.ok((await frame.boundingBox()).width > 900);
  await button("Hide sidebar").click();
  await button("Show sidebar").click();
  assert.equal((await side.boundingBox()).width, 260);
  await menu.click();
  await show("UTM");
  assert.ok(await row("UTM").isVisible());
  assert.match(await selected.innerText(), /UTM/);
  const list = await frame.locator(".dg-sources").boundingBox();
  const target = await selected.boundingBox();
  assert.ok(target.y >= list.y && target.y + target.height <= list.y + list.height);
});

test("tab counts, empty search, Bundle ID, keyboard movement and disclosure", async t => {
  const { frame, search, selected, tab, open, row } = await desktop(t);
  await open();
  await search.fill("duo-workbench-check-999");
  await frame.getByText("Pick an app to read its changelog.").waitFor();
  assert.equal(await selected.count(), 0);
  await search.press("Escape");
  assert.equal(await search.inputValue(), "");
  await search.press("ArrowDown");
  assert.ok(await search.evaluate(el => el === document.activeElement));
  await search.fill("example.duo.bruno");
  assert.match(await selected.innerText(), /Bruno\nexample.duo.bruno/);
  await tab("CLI").click();
  assert.equal(await search.inputValue(), "example.duo.bruno");
  assert.equal(await selected.count(), 0);
  await tab("Remote").click();
  assert.equal(await search.inputValue(), "");
  await tab("Apps").click();
  await search.press("Escape");
  await row("Bruno").click();
  await row("Bruno").press("ArrowDown");
  assert.match(await selected.innerText(), /Goose/);
  await selected.press("ArrowLeft");
  await frame.locator('[data-section="GitHub Releases"]').press("ArrowLeft");
  assert.equal(await row("Bruno").count(), 0);
  await frame.getByText("Select an app").waitFor();
  await frame.locator('[data-section="GitHub Releases"]').press("ArrowRight");
  await row("Bruno").click();
  await selected.press("End");
  assert.ok(await selected.evaluate(el => el === document.activeElement));
});

test("release-note layout, keyboard copy fallback and simulated page hand-off", async t => {
  const { page, frame, button, show } = await desktop(t);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await show("Bruno");
  await frame.locator(".wb-version").filter({ hasText: "4.1.0" }).click();
  assert.equal(await frame.locator(".wb-note strong").innerText(), "4.1.0");
  await button("Long scroll").click();
  assert.equal(await frame.locator(".wb-note").count(), 3);
  await button("Copy the 4.1.0 release notes").press("Enter");
  await frame.getByText("Select the text and copy it manually.").waitFor();
  assert.match(await page.evaluate(() => getSelection().toString()), /Sample release notes/);
  await button("Side by side").click();
  assert.equal(await frame.locator(".wb-note strong").innerText(), "4.1.0");
  await button("Open page").click();
  const sheet = page.getByRole("dialog");
  await sheet.getByText(/Demo only/).waitFor();
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "hidden" });
  await button("Electron").click();
  await frame.getByRole("dialog", { name: "Electron" }).waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await frame.getByRole("dialog").isHidden());
});

test("source preferences, star, skip and ignore propagate between the menu, window and settings", async t => {
  const { page, menu, panel, frame, show, row, item, button, action, search } = await desktop(t);
  await show("Bruno");
  await button("Star App").click();
  await frame.locator('[data-section="Starred"] [data-row="example.duo.bruno"]').waitFor();
  await button("Sort").click();
  await page.getByRole("menuitemcheckbox", { name: "None" }).click();
  assert.equal(await frame.locator('[data-section="GitHub Releases"]').count(), 0);
  await menu.click();
  await panel.locator(".pd-sort-trigger").click();
  assert.ok(await panel.getByRole("menuitemradio", { name: "None" }).isChecked());
  await page.keyboard.press("Escape");
  await action(item("Bruno"), "Skip 4.2.1");
  assert.equal(await item("Bruno").count(), 0);
  await panel.getByRole("checkbox").check();
  assert.match(await item("Bruno").innerText(), /Skipped/);
  await action(item("Bruno"), "Changelog");
  assert.equal(await button("Update 4.2.1").count(), 0);
  await action(row("Bruno"), "Don’t skip 4.2.1");
  await action(row("Bruno"), "Ignore Bruno");
  assert.equal(await row("Bruno").count(), 0);
  await search.fill("Bruno");
  assert.match(await row("Bruno").innerText(), /Ignored/);
  await button("Settings").click();
  const settings = page.locator(".pd-settings");
  await settings.getByRole("option", { name: "Ignored", exact: true }).click();
  await settings.locator(".dg-form-row").filter({ hasText: "Bruno" }).getByRole("button", { name: "Unignore" }).click();
  await settings.getByRole("button", { name: "Close Settings" }).click();
  await button("Update 4.2.1").waitFor();
});

test("first failed check, individual retry and rescan are independent of app installation", async t => {
  const { panel, frame, menu, item, show, button } = await desktop(t);
  const scan = panel.getByRole("button", { name: "Rescan and check for updates" });
  await scan.click();
  assert.ok(await scan.isDisabled());
  await panel.locator(".pd-show-failed").click();
  await item("IINA").locator("[title*='retry']").waitFor();
  await show("IINA");
  await button("Retry").click();
  await frame.locator(".wb-caption").filter({ hasText: "1.5.0" }).waitFor();
  await menu.click();
  await panel.locator(".pd-failures").waitFor({ state: "hidden" });
  await scan.click();
  await panel.locator(".pd-status").filter({ hasText: /updates available/ }).waitFor();
  assert.equal(await panel.locator("[data-check-failed]").count(), 0);
});

test("a download can be cancelled from the other surface, fail once and succeed after retry", async t => {
  const { menu, item, panel, show, button, frame } = await desktop(t);
  await show("Handy");
  await button("Update 0.9.8").click();
  await menu.click();
  await item("Handy").getByRole("button", { name: "Cancel update" }).click();
  await item("Handy").getByRole("button", { name: "Update", exact: true }).click();
  await item("Handy").getByRole("progressbar").waitFor();
  await item("Handy").getByRole("button", { name: "Retry" }).waitFor();
  await menu.click();
  await frame.getByText("Last update failed").first().waitFor();
  await button("Retry").click();
  await frame.locator(".wb-summary").getByRole("progressbar").waitFor();
  await frame.locator(".wb-caption").filter({ hasText: "Updated" }).waitFor();
  await menu.click();
  await item("Handy").locator(".pd-done").waitFor();
  await item("Handy").waitFor({ state: "detached" });
  await panel.getByRole("checkbox").check();
  assert.match(await item("Handy").innerText(), /v0.9.8/);
  assert.equal(await item("Handy").locator(".pd-row-button").count(), 0);
});

test("Cancel All stops queued and active batch rows without cancelling a manual install", async t => {
  const { panel, item } = await desktop(t);
  await item("Bruno").getByRole("button", { name: "Update", exact: true }).click();
  await panel.getByRole("button", { name: "Update All", exact: true }).click();
  assert.ok(await panel.getByRole("button", { name: "Cancel queued update" }).count() > 1);
  assert.equal(await panel.getByRole("button", { name: "Cancel update", exact: true }).count(), 3);
  await panel.getByRole("button", { name: "Cancel All", exact: true }).click();
  assert.equal(await panel.getByRole("button", { name: "Cancel queued update" }).count(), 0);
  assert.equal(await panel.getByRole("button", { name: "Cancel update", exact: true }).count(), 1);
  await item("Bruno").locator(".pd-done").waitFor();
});

test("finishing a full batch leaves the interrupted download actionable and ends at zero apps", async t => {
  const { page, panel, item } = await desktop(t);
  await page.clock.install();
  await panel.getByRole("button", { name: "Update All", exact: true }).click();
  for (let i = 0; i < 7; i++) await page.clock.fastForward(7000);
  assert.equal(await panel.locator(".pd-row").count(), 1);
  await item("Handy").getByRole("button", { name: "Retry", exact: true }).click();
  await page.clock.fastForward(8000);
  await panel.getByText("Everything is up to date").waitFor();
  assert.equal(await panel.locator(".pd-row").count(), 0);
});

test("restore confirms the selected backup and makes the old version actionable again", async t => {
  const { page, item, tab, selected, frame, button, action } = await desktop(t);
  await action(item("Bruno"), "Restore 4.0.0");
  await frame.locator(".wb-diff").waitFor();
  assert.match(await selected.innerText(), /Bruno/);
  await button("Restore 4.0.0").click();
  const confirm = frame.getByRole("alertdialog");
  await confirm.waitFor();
  await page.keyboard.press("Escape");
  await confirm.waitFor({ state: "hidden" });
  assert.ok(await button("Restore 4.0.0").evaluate(node => document.activeElement === node));
  await button("Restore 4.0.0").click();
  await confirm.getByRole("button", { name: "Restore", exact: true }).click();
  await confirm.waitFor({ state: "hidden" });
  assert.doesNotMatch(await frame.locator(".dg-sources").innerText(), /Bruno/);
  await tab("Apps").click();
  await frame.locator('[data-row="example.duo.bruno"]').click();
  await frame.locator(".wb-caption").filter({ hasText: "4.0.0 → 4.2.1" }).waitFor();
  await button("Update 4.2.1").waitFor();
});

test("turning backups on commits the pre-update version even after the window has closed", async t => {
  const { page, panel, frame, tab, row, button, show, open, menu } = await desktop(t);
  await panel.getByRole("button", { name: "Settings", exact: true }).click();
  const settings = page.locator(".pd-settings");
  await settings.getByRole("option", { name: "Backups", exact: true }).click();
  await settings.getByRole("checkbox", { name: "Keep a backup of the previous version" }).check();
  await settings.getByRole("button", { name: "Close Settings" }).click();
  await menu.click();
  await show("Bruno");
  await button("Update 4.2.1").click();
  await button("Close DuoUpdater").click();
  await frame.waitFor({ state: "hidden" });
  await menu.click();
  await panel.locator(".pd-row").filter({ hasText: "Bruno" }).waitFor({ state: "detached" });
  await open();
  await tab("Restore").click();
  assert.match(await row("Bruno").innerText(), /4.2.1 → 4.1.0/);
  assert.equal(await row("Bruno").count(), 1);
});

test("individual command-line work updates group totals, supports cancellation and stays local", async t => {
  const { menu, panel, frame, selected, button } = await desktop(t);
  const brew = panel.locator(".pd-cli .pd-tool").filter({ hasText: "Homebrew" });
  await brew.locator(".pd-tool-link").click();
  await selected.filter({ hasText: "demo-homebrew-01" }).waitFor();
  await button("Update").click();
  await menu.click();
  await brew.getByRole("button", { name: "Cancel update" }).click();
  await menu.click();
  await button("Update").click();
  await selected.filter({ hasText: "Up to date" }).waitFor();
  await menu.click();
  assert.match(await brew.innerText(), /17 updates/);
  await panel.getByRole("button", { name: "Show groups" }).click();
  await panel.locator(".pd-tools-page .pd-tool-link").filter({ hasText: /^npm$/ }).click();
  await selected.filter({ hasText: "demo-npm-01" }).waitFor();
  await frame.getByRole("button", { name: /Upgrade All/ }).click();
  await selected.filter({ hasText: "Up to date" }).waitFor();
  await menu.click();
  assert.match(await panel.locator(".pd-cli").innerText(), /5 updates/);
});

test("remote packages follow verified examples, with no outgoing host requests or install controls", async t => {
  const { page, frame, open, tab, button, search, selected } = await desktop(t);
  const requests = [];
  page.on("request", req => requests.push(new URL(req.url()).hostname));
  await open();
  await tab("Remote").click();
  await button("Manage Hosts…").click();
  const settings = page.locator(".pd-settings");
  const control = name => settings.getByRole("button", { name, exact: true });
  await control("Add Host…").click();
  await control("SSH Config").click();
  await settings.getByRole("menuitem", { name: "studio.example" }).click();
  await control("Test Connection").click();
  await control("Install Remote CLI").click();
  await settings.getByRole("alertdialog").getByRole("button", { name: "Install Remote CLI" }).click();
  await settings.getByText(/· Verified/).waitFor();
  await control("Add Host").click();
  await control("Close Settings").click();
  await selected.filter({ hasText: "demo-editor" }).waitFor();
  await search.fill("terminal");
  assert.match(await selected.innerText(), /demo-terminal/);
  await button("Check all remote hosts").click();
  await frame.getByText("Last checked").waitFor();
  assert.equal(await button("Install").count(), 0);
  const timestamp = frame.locator(".wb-diff dd").last();
  const checked = await timestamp.innerText();
  await button("Manage Hosts…").click();
  await settings.locator(".pd-host-row").click();
  await settings.getByRole("textbox", { name: "Name" }).fill("Studio");
  await control("Save").click();
  await control("Close Settings").click();
  await frame.locator(".wb-summary").filter({ hasText: "Studio" }).waitFor();
  assert.equal(await frame.getByText("Last checked").count(), 1);
  assert.equal(await timestamp.innerText(), checked);
  await tab("Apps").click();
  await tab("Remote").click();
  assert.equal(await timestamp.innerText(), checked);
  await button("Manage Hosts…").click();
  await settings.locator(".pd-host-row").click();
  await settings.getByRole("textbox", { name: "Port" }).fill("2222");
  await control("Test Connection").click();
  await control("Install Remote CLI").click();
  await settings.getByRole("alertdialog").getByRole("button", { name: "Install Remote CLI" }).click();
  await settings.getByRole("dialog").getByText(/· Verified/).waitFor();
  await control("Save").click();
  await control("Close Settings").click();
  await selected.filter({ hasText: "demo-terminal" }).waitFor();
  assert.equal(await frame.getByText("Last checked").count(), 0);
  assert.ok(!requests.includes("studio.example"));
});

test("a compact sidebar overlays the detail and hides after activating a row", async t => {
  const { page, frame, show, row } = await desktop(t, { viewport: { width: 585, height: 810 } }, "/de");
  await show("Bruno");
  const toggle = frame.locator(".dg-sidebar-toggle");
  assert.ok(await frame.locator(".dg-sidebar").evaluate(node => node.inert));
  await toggle.click();
  await frame.getByRole("searchbox").fill("handy");
  await row("Handy").press("Enter");
  assert.ok(await frame.locator(".dg-sidebar").evaluate(node => node.inert));
  assert.ok(await toggle.evaluate(node => document.activeElement === node));
  await frame.locator(".wb-summary").filter({ hasText: "Handy" }).waitFor();
  assert.ok(await frame.locator(".dg-main").evaluate(node => node.scrollWidth <= node.clientWidth));
  await page.setViewportSize({ width: 1420, height: 930 });
  await frame.getByRole("searchbox").waitFor();
  assert.equal(await frame.getByRole("searchbox").inputValue(), "handy");
});

test("Retry Failed clears the banner without starting an install", async t => {
  const { panel } = await desktop(t);
  await panel.getByRole("button", { name: "Rescan and check for updates" }).click();
  const banner = panel.locator(".pd-failures");
  await banner.getByRole("button", { name: /Retry/ }).click();
  await banner.waitFor({ state: "hidden" });
  assert.equal(await panel.getByRole("progressbar").count(), 0);
  assert.ok(await panel.getByRole("button", { name: "Update All" }).isEnabled());
});

test("rapid row changes settle on the last row, tab switches and direct links supersede queued details", async t => {
  const { menu, page, show, frame, tab, row, selected, button } = await desktop(t);
  await show("Bruno");
  assert.ok(await selected.evaluate(node => document.activeElement === node));
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  assert.match(await selected.innerText(), /Handy/);
  await frame.locator(".wb-summary").filter({ hasText: "Handy" }).waitFor();
  await row("Jan").press("ArrowUp");
  await row("Jan").click();
  await tab("CLI").click();
  await frame.locator(".wb-summary").filter({ hasText: "demo-homebrew" }).waitFor();
  await tab("Apps").click();
  await frame.locator(".wb-summary").filter({ hasText: "Jan" }).waitFor();
  await row("Bruno").click();
  await menu.click();
  await show("Handy");
  await button("Update 0.9.8").waitFor();
  assert.match(await selected.innerText(), /Handy/);
});

test("Add Host opens the same local editor directly in the workbench", async t => {
  const { page, frame, open, tab, button } = await desktop(t);
  await open();
  await tab("Remote").click();
  await button("Add Host…").click();
  const sheet = frame.getByRole("dialog", { name: "Add Host" });
  await sheet.getByRole("textbox", { name: "Host", exact: true }).fill("studio.example");
  await sheet.getByRole("button", { name: "Add Host", exact: true }).click();
  await sheet.waitFor({ state: "hidden" });
  await frame.getByText(/studio\.example · Setup required/).waitFor();
  assert.equal(await page.locator(".pd-settings").count(), 0);
});

test("arrow navigation stays in the tab strip and can cross multiple tabs", async t => {
  const { open, tab, page } = await desktop(t);
  await open();
  await tab("Apps").press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  assert.equal(await tab("Remote").getAttribute("aria-selected"), "true");
  assert.ok(await tab("Remote").evaluate(el => el === document.activeElement));
  await page.keyboard.press("ArrowLeft");
  assert.ok(await tab("CLI").evaluate(el => el === document.activeElement));
});

test("search reveals matches in collapsed CLI groups until the query clears", async t => {
  const { open, tab, frame, search, selected } = await desktop(t);
  await open();
  await tab("CLI").click();
  const brew = frame.locator('[data-section="Homebrew"]');
  await brew.locator(".dg-source-heading").click();
  await search.fill("demo-homebrew-01");
  assert.equal(await brew.getAttribute("aria-expanded"), "true");
  assert.match(await selected.innerText(), /demo-homebrew-01/);
  await search.press("Escape");
  assert.equal(await brew.getAttribute("aria-expanded"), "false");
});

test("a new star stays selected in a previously collapsed group", async t => {
  const { show, row, frame, button, selected } = await desktop(t);
  await show("Bruno");
  await button("Star App").click();
  const starred = frame.locator('[data-section="Starred"]');
  await starred.locator(".dg-source-heading").click();
  await row("Handy").click();
  await button("Star App").click();
  assert.match(await selected.innerText(), /Handy/);
  assert.equal(await starred.getAttribute("aria-expanded"), "true");
  await starred.locator(".dg-source-heading").click();
  assert.equal(await starred.getAttribute("aria-expanded"), "false");
  assert.equal(await selected.count(), 0);
});

test("explicit Changelog and Restore links always reopen the requested lens", async t => {
  const { show, menu, item, action, frame } = await desktop(t);
  await show("Bruno");
  const lens = name => frame.getByRole("radio", { name, exact: true });
  await lens("Bundle Diff").check();
  await menu.click();
  await action(item("Bruno"), "Changelog");
  assert.ok(await lens("Release Notes").isChecked());
  await menu.click();
  await action(item("Bruno"), "Restore 4.0.0");
  await lens("Release Notes").check();
  await menu.click();
  await action(item("Bruno"), "Restore 4.0.0");
  assert.ok(await lens("Bundle Diff").isChecked());
});

test("cleanup counts only selected copies still present after an install", async t => {
  const { page, panel, menu, item } = await desktop(t);
  const settings = page.locator(".pd-settings");
  const gear = panel.getByRole("button", { name: "Settings", exact: true });
  await gear.click();
  await settings.getByRole("option", { name: "Backups", exact: true }).click();
  await settings.getByRole("checkbox", { name: "Keep a backup of the previous version" }).check();
  await menu.click();
  await page.clock.install();
  await item("Bruno").getByRole("button", { name: "Update", exact: true }).click();
  await gear.click();
  const clean = settings.getByRole("button", { name: "Clean Up…" });
  await clean.click();
  const dialog = settings.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete 2 (270 MB)" }).waitFor();
  await page.clock.fastForward(8000);
  await dialog.locator(".pd-backup-list").getByText(/4.1.0/).waitFor();
  assert.match(await dialog.innerText(), /Select All/);
  const remove = dialog.getByRole("button", { name: "Delete 1 (22 MB)" });
  await remove.click();
  await clean.click();
  assert.match(await dialog.innerText(), /Bruno/);
  assert.doesNotMatch(await dialog.innerText(), /Maccy/);
});

test("remote search overrides collapse and new hosts cannot inherit a previous check", async t => {
  const { open, tab, frame, button, search, selected } = await desktop(t);
  await open();
  await tab("Remote").click();
  async function add(name) {
    await button("Add Host…").click();
    const sheet = frame.getByRole("dialog", { name: "Add Host" });
    await sheet.getByRole("textbox", { name: "Host", exact: true }).fill(name);
    await button("Test Connection").click();
    await button("Install Remote CLI").click();
    await frame.getByRole("alertdialog").getByRole("button", { name: "Install Remote CLI" }).click();
    await sheet.getByText(/· Verified/).waitFor();
    await button("Add Host").click();
    await sheet.waitFor({ state: "hidden" });
  }
  await add("studio.example");
  await button("Check all remote hosts").click();
  await frame.getByText("Last checked").waitFor();
  await add("workshop.example");
  await search.fill("workshop");
  await frame.locator(".dg-source-row").filter({ hasText: "demo-terminal" }).click();
  await tab("Apps").click();
  await search.fill("code");
  await tab("Remote").click();
  assert.match(await selected.innerText(), /demo-terminal/);
  await frame.locator(".wb-summary").filter({ hasText: "workshop.example" }).waitFor();
  assert.equal(await frame.getByText("Last checked").count(), 0);
  await search.press("Escape");
  const host = frame.locator("[data-section]").filter({ hasText: "studio.example" });
  await host.locator(".dg-source-heading").click();
  await search.fill("studio");
  assert.match(await selected.innerText(), /demo-editor/);
  await frame.getByText("Last checked").waitFor();
  await search.press("Escape");
  assert.equal(await host.getAttribute("aria-expanded"), "false");
});

test("clearing shared search in Apps leaves the CLI disclosure intact", async t => {
  const { open, tab, frame, search, selected } = await desktop(t);
  await open();
  await tab("CLI").click();
  const brew = frame.locator('[data-section="Homebrew"]');
  await brew.locator(".dg-source-heading").click();
  await search.fill("demo-homebrew-01");
  assert.match(await selected.innerText(), /demo-homebrew-01/);
  await tab("Apps").click();
  await search.press("Escape");
  await tab("CLI").click();
  assert.equal(await brew.getAttribute("aria-expanded"), "false");
});

test("a Restore selection cannot reopen a group explicitly closed in Apps", async t => {
  const { show, tab, frame, selected } = await desktop(t);
  await show("Bruno");
  const github = frame.locator('[data-section="GitHub Releases"]');
  await github.locator(".dg-source-heading").click();
  assert.equal(await selected.count(), 0);
  await tab("Restore").click();
  assert.match(await selected.innerText(), /Bruno/);
  await tab("Apps").click();
  assert.equal(await github.getAttribute("aria-expanded"), "false");
  assert.equal(await selected.count(), 0);
});

test("filtered Apps keep the selected match when visiting other tabs until the query changes", async t => {
  const { open, tab, row, search, selected, frame } = await desktop(t);
  await open();
  await search.fill("code");
  await row("OpenCode").click();
  await tab("CLI").click();
  await tab("Apps").click();
  assert.match(await selected.innerText(), /OpenCode/);
  await search.fill("code ");
  assert.match(await selected.innerText(), /OpenCode/);
  await frame.locator(".wb-summary").filter({ hasText: "OpenCode" }).waitFor();
  await tab("Remote").click();
  await search.fill("demo");
  await tab("Apps").click();
  assert.match(await selected.innerText(), /OpenCode/);
  await tab("CLI").click();
  await search.fill("Bruno");
  await tab("Apps").click();
  assert.match(await selected.innerText(), /Bruno/);
});

test("a CLI match survives a round trip without reopening its group after clearing search", async t => {
  const { open, tab, row, search, selected, frame } = await desktop(t);
  await open();
  await tab("CLI").click();
  const brew = frame.locator('[data-section="Homebrew"]');
  await brew.locator(".dg-source-heading").click();
  await search.fill("homebrew");
  await row("demo-homebrew-02").click();
  await tab("Apps").click();
  await tab("CLI").click();
  assert.match(await selected.innerText(), /demo-homebrew-02/);
  await tab("Apps").click();
  await search.press("Escape");
  await tab("CLI").click();
  assert.equal(await brew.getAttribute("aria-expanded"), "false");
  await search.fill("homebrew");
  assert.match(await selected.innerText(), /demo-homebrew-01/);
});

test("the first filtered Restore visit follows Apps, then each keeps its own selected match", async t => {
  const { show, tab, row, search, selected, frame } = await desktop(t);
  await show("Bruno");
  const github = frame.locator('[data-section="GitHub Releases"]');
  await github.locator(".dg-source-heading").click();
  await search.fill("example.duo.");
  await row("Maccy").click();
  await tab("Restore").click();
  assert.match(await selected.innerText(), /Maccy/);
  await row("Bruno").click();
  await tab("Apps").click();
  assert.match(await selected.innerText(), /Maccy/);
  await tab("Restore").click();
  assert.match(await selected.innerText(), /Bruno/);
  await search.press("Escape");
  await tab("Apps").click();
  assert.equal(await github.getAttribute("aria-expanded"), "false");
  assert.equal(await selected.count(), 0);
});

test("an app without a backup leaves Restore on its previous matching backup", async t => {
  const { open, tab, row, search, selected } = await desktop(t);
  await open();
  await tab("Restore").click();
  await row("Maccy").click();
  await tab("Apps").click();
  await search.fill("example.duo.");
  await row("OpenCode").click();
  await tab("Restore").click();
  assert.match(await selected.innerText(), /Maccy/);
  await search.press("Escape");
  assert.match(await selected.innerText(), /Maccy/);
});

test("a Changelog link replaces the shared search to show an ignored app", async t => {
  const { show, menu, panel, tab, search, selected, row, item, action } = await desktop(t);
  await show("Bruno");
  await action(row("Bruno"), "Ignore Bruno");
  await search.fill("code");
  await row("OpenCode").click();
  await tab("CLI").click();
  await menu.click();
  await panel.getByRole("searchbox").fill("Bruno");
  await action(item("Bruno"), "Changelog");
  assert.equal(await tab("Apps").getAttribute("aria-selected"), "true");
  assert.equal(await search.inputValue(), "example.duo.bruno");
  assert.match(await selected.innerText(), /Bruno/);
  await search.press("Escape");
  assert.equal(await row("Bruno").count(), 0);
});
