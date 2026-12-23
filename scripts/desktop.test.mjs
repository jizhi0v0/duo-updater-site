import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { demoPage } from "./demo-browser.mjs";

const button = (node, name) => node.getByRole("button", { name, exact: true });
const radio = (node, name) => node.getByRole("radio", { name, exact: true });
const option = (node, name) => node.getByRole("option", { name, exact: true });
const focused = node => node.evaluate(item => item === document.activeElement);
const windowNames = {
  settings: "Settings", main: "DuoUpdater", network: "Network", releases: "Release Log",
  changes: "What's New", report: "Report a Problem",
};

async function desktop(t, options, path) {
  const { page, menu, panel } = await demoPage(t, options, path);
  const root = page.locator(".pd-desktop");
  const workspace = id => root.locator('[data-window="' + id + '"]');
  const frame = id => workspace(id).locator(".dg-surface");
  const active = id => workspace(id).locator(".dg-frame:not([data-inactive])").waitFor();
  const row = name => panel.locator(".pd-row").filter({ hasText: name });
  const expose = async () => {
    if (await menu.getAttribute("aria-expanded") === "false") await menu.click();
    await panel.waitFor();
  };
  const open = async id => {
    await expose();
    await button(panel, id === "main" ? /Open Window/ : windowNames[id]).click();
    await active(id);
    return frame(id);
  };
  const close = async id => {
    await button(frame(id), "Close " + windowNames[id]).click();
    await frame(id).waitFor({ state: "hidden" });
  };
  const quit = async () => {
    await expose();
    await button(panel, "Quit").click();
  };
  const start = async name => {
    await expose();
    await button(row(name), "Update").click();
  };
  const restart = button(root, "Relaunch DuoUpdater");
  const dialog = root.getByRole("alertdialog");
  return { page, root, panel, menu, open, close, frame, workspace, active, expose, quit, restart, dialog, row, start };
}

test("the app stack retains selection, focus and order across close and minimize", async t => {
  const { open, close, workspace, active, frame, root } = await desktop(t, { colorScheme: "dark" });
  const main = await open("main");
  const search = main.getByRole("searchbox");
  await search.fill("Bruno");
  const settings = await open("settings");
  await settings.getByRole("searchbox").fill("Backup");
  const log = await open("releases");
  const depth = () => root.locator('.pd-workspace[data-state="open"]').evaluateAll(nodes =>
    nodes.sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex)).map(node => node.dataset.window));
  assert.deepEqual(await depth(), ["releases", "settings", "main"]);
  await button(log, "Minimize Release Log").click();
  await active("settings");
  assert.ok(await focused(settings.getByRole("searchbox")));
  await close("settings");
  await active("main");
  assert.ok(await focused(search));
  assert.equal(await search.inputValue(), "Bruno");
  await open("network");
  await button(workspace("releases"), "Release Log").click();
  await active("releases");
  assert.deepEqual(await depth(), ["releases", "network", "main"]);
  await close("releases");
  await active("network");
  await close("network");
  await active("main");
  assert.equal(await frame("main").locator('[aria-selected="true"].dg-source-row').count(), 1);
  await open("settings");
  assert.equal(await settings.getByRole("searchbox").inputValue(), "Backup");
});

test("cycle both ways, find, and open Settings with the keyboard while the demo has focus", async t => {
  const { page, open, active, frame, close, panel, expose } = await desktop(t);
  const main = await open("main");
  const search = main.getByRole("searchbox");
  await button(main, "Hide sidebar").click();
  await button(main, "Show sidebar").press("Control+f");
  assert.ok(await focused(search));
  await search.fill("Handy");
  await search.press("Meta+,");
  await active("settings");
  const settings = frame("settings");
  await settings.getByRole("searchbox").fill("Xcode");
  await open("changes");
  await page.keyboard.press("F6");
  await active("settings");
  assert.ok(await focused(settings.getByRole("searchbox")));
  await page.keyboard.press("F6");
  await active("main");
  assert.ok(await focused(search));
  await page.keyboard.press("Shift+F6");
  await active("settings");
  await close("settings");
  await active("main");
  await expose();
  await button(panel, "Settings").press("Control+f");
  assert.ok(await focused(panel.getByRole("searchbox")));
  await panel.getByRole("searchbox").press("Control+,");
  await active("settings");
  assert.equal(await settings.getByRole("searchbox").inputValue(), "Xcode");
});

test("open menus own shortcuts even while focus stays on a picker trigger or the search field", async t => {
  const { page, open, expose, panel, active, menu } = await desktop(t);
  await open("main");
  const settings = await open("settings");
  const picker = settings.locator("[data-setting=checkFrequency]").getByRole("combobox");
  await picker.click();
  assert.ok(await focused(picker));
  await page.keyboard.press("F6");
  assert.equal(await picker.getAttribute("aria-expanded"), "true");
  await active("settings");
  await page.keyboard.press("Escape");
  await page.keyboard.press("F6");
  await active("main");
  await expose();
  const search = panel.getByRole("searchbox");
  await search.focus();
  await button(panel, "Sort").click();
  assert.ok(await focused(search));
  await page.keyboard.press("Control+,");
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  assert.ok(await panel.getByRole("menu").isVisible());
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+,");
  await active("settings");
});

test("an inactive pointer hit raises the right window and a cancelled drag preserves placement", async t => {
  const { page, open, active, root } = await desktop(t);
  const main = await open("main");
  await open("settings");
  const bounds = await main.boundingBox();
  const x = bounds.x + 320, y = bounds.y + 24;
  await page.mouse.click(x, y, { button: "right" });
  await active("settings");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 34, y + 16, { steps: 4 });
  await active("main");
  assert.equal(await root.locator("[data-drag=move]").count(), 1);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.deepEqual(await main.boundingBox(), bounds);
  assert.equal(await root.locator("[data-drag]").count(), 0);
});

test("Release Log separates approximate days from exact times and links to the selected app", async t => {
  const { open, frame, active, close } = await desktop(t);
  const log = await open("releases");
  const box = await log.boundingBox();
  assert.deepEqual([box.width, box.height], [520, 620]);
  const timeline = log.locator(".pd-history-list").first();
  const entry = timeline.locator("button").filter({ hasText: "Maccy" });
  await entry.scrollIntoViewIfNeeded();
  const y = await timeline.evaluate(node => node.scrollTop);
  assert.ok(y > 0);
  await radio(log, "Patterns").check();
  await log.getByText(/No exact release times/).waitFor();
  await log.getByRole("combobox", { name: "App" }).click();
  await option(log, "Maccy").click();
  await log.locator(".pd-history-list:visible").getByText(/≈ .*2026/).waitFor();
  await radio(log, "Timeline").check();
  assert.equal(await timeline.evaluate(node => node.scrollTop), y);
  await entry.click();
  await active("main");
  await frame("main").locator(".wb-summary").filter({ hasText: "Maccy" }).waitFor();
  await close("main");
  await active("releases");
  assert.ok(await radio(log, "Timeline").isChecked());
  assert.ok(await timeline.locator("button").count() > 10);
});

test("What's New shows the pinned notes and preserves the selected version across a reopen", async t => {
  const { open, close, panel, expose } = await desktop(t);
  assert.equal(await panel.locator(".pd-self").getAttribute("data-seen"), null);
  const changes = await open("changes");
  const body = changes.locator(".pd-release-notes");
  assert.equal(await body.locator("h2").innerText(), "0.5.50");
  assert.match(await body.innerText(), /Scans use less memory/);
  await changes.getByRole("option", { name: /0.5.50/ }).press("ArrowDown");
  assert.equal(await body.locator("h2").innerText(), "0.5.49");
  await close("changes");
  await expose();
  assert.equal(await panel.locator(".pd-self").getAttribute("data-seen"), "true");
  await open("changes");
  assert.equal(await body.locator("h2").innerText(), "0.5.49");
  await changes.getByRole("option", { name: /0.5.48/ }).click();
  assert.equal(await body.locator("h2").innerText(), "0.5.48");
});

test("What's New lists the full history, keeps the heading visible and scrolls each version from the top", async t => {
  const { open, page } = await desktop(t, { colorScheme: "dark" });
  const changes = await open("changes");
  const rail = changes.getByRole("listbox", { name: "Releases" });
  const notes = changes.locator(".pd-release-notes");
  const heading = notes.locator("h2");
  const body = notes.locator(".dg-detail-content");
  const latest = rail.getByRole("option", { name: /0\.5\.50/ });
  const versions = [...(await readFile(new URL("../content/changelog.md", import.meta.url), "utf8"))
    .matchAll(/^## (\S+) *$/gm)].map(match => match[1]);
  assert.deepEqual(await rail.getByRole("option").locator(".dg-list-label > span").allTextContents(), versions);
  assert.match(await latest.innerText(), /2026-12-20/);
  assert.equal(await notes.locator("time").innerText(), "2026-12-20");
  assert.ok(await notes.getByText("Installed", { exact: true }).isVisible());
  await latest.press("End");
  await body.getByText(/Update All/).first().waitFor();
  assert.ok(await focused(rail.getByRole("option", { name: /0\.1\.9/ })));
  assert.equal(await heading.innerText(), "0.1.9");
  assert.equal(await notes.getByText("Installed", { exact: true }).count(), 0);
  // This historic entry has no upstream publication date.
  await rail.getByRole("option", { name: /^0\.3\.4$/ }).click();
  assert.equal(await notes.locator("time").count(), 0);
  assert.match(await body.innerText(), /network hiccups/);
  await page.setViewportSize({ width: 600, height: 760 });
  const longRelease = rail.getByRole("option", { name: /^0\.3\.72 / });
  await longRelease.click();
  assert.equal(await heading.innerText(), "0.3.72");
  const y = (await heading.boundingBox()).y;
  assert.ok(await body.evaluate(el => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop > 0;
  }));
  assert.equal((await heading.boundingBox()).y, y);
  await longRelease.press("Home");
  assert.equal(await heading.innerText(), "0.5.50");
  assert.equal(await body.evaluate(el => el.scrollTop), 0);
  await latest.press("ArrowDown");
  assert.equal(await heading.innerText(), "0.5.49");
  assert.equal(await body.evaluate(el => el.scrollTop), 0);
});

test("What's New copies only the chosen version and offers manual selection when access is denied", async t => {
  const { open, page } = await desktop(t);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: {
    writeText: async text => { window.copied = text; },
  }, configurable: true }));
  const changes = await open("changes");
  await button(changes, "Copy the 0.5.50 release notes").click();
  const raw = await readFile(new URL("../content/changelog.md", import.meta.url), "utf8");
  assert.equal(await page.evaluate(() => window.copied), raw.split("## 0.5.50\n")[1].split("\n## ")[0].trim());
  await changes.getByRole("option", { name: /^0\.3\.4$/ }).click();
  const copy = button(changes, "Copy the 0.3.4 release notes");
  await copy.click();
  const old = await page.evaluate(() => window.copied);
  assert.match(old, /^- \*\*App Store updates now ride out network hiccups/);
  assert.match(old, /\n- \*\*Apps that update themselves/);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.click();
  await changes.getByText("Select the text and copy it manually.").waitFor();
  const manual = changes.getByRole("textbox", { name: "Copy the 0.3.4 release notes" });
  assert.ok(await focused(manual));
  assert.equal(await manual.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), old);
  await manual.press("Escape");
  assert.ok(await focused(copy));
  await manual.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => window.copied), old);
});

test("older notes load on demand, retry without losing the selection and fall back to English", async t => {
  const { page, panel, frame } = await desktop(t, {}, "/zh-hans");
  let requests = 0;
  await page.route("**/zh-hans/changelog/notes.json", route => {
    requests++;
    return requests === 1 ? route.fulfill({ status: 503 }) : route.continue();
  });
  const home = await page.reload();
  assert.doesNotMatch(await home.text(), /network hiccups|包括幕布|including Mubu/);
  await page.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
  await panel.locator(".pd-self").click();
  const changes = frame("changes");
  const notes = changes.locator(".pd-release-notes");
  await notes.getByText(/扫描时占用的内存更少/).waitFor();
  assert.equal(requests, 0);
  await changes.getByRole("option", { name: /0\.5\.49/ }).click();
  await button(changes, "重试").waitFor();
  assert.equal(await notes.locator("h2").innerText(), "0.5.49");
  assert.doesNotMatch(await notes.innerText(), /扫描时占用的内存更少/);
  await button(changes, "重试").click();
  await notes.getByRole("heading", { name: "新增" }).waitFor();
  await changes.getByRole("option", { name: /^0\.3\.4$/ }).click();
  assert.match(await notes.locator('[lang="en"]').innerText(), /network hiccups/);
  assert.equal(requests, 2);
});

test("an incomplete archive offers the localized changelog while older notes are unavailable", async t => {
  const { page, panel, frame } = await desktop(t, {}, "/de");
  await page.route("**/de/changelog/notes.json", route => route.fulfill({ json: [] }), { times: 1 });
  await panel.locator(".pd-self").click();
  const changes = frame("changes");
  await changes.getByRole("option", { name: /^0\.5\.49 / }).click();
  const link = changes.getByRole("link");
  assert.equal(await link.getAttribute("href"), "/de/changelog#0.5.49");
  await changes.locator(".pd-history-empty").getByRole("button").click();
  await changes.getByText(/Raycast Agents/).first().waitFor();
  assert.equal(await changes.locator("h2").innerText(), "0.5.49");
});

test("What's New ignores a late archive failure after switching versions and reopening", async t => {
  const { page, open, close } = await desktop(t);
  const changes = await open("changes");
  const notes = changes.locator(".pd-release-notes");
  await page.evaluate(() => {
    const fetch = window.fetch;
    window.fetch = (resource, options) => {
      if (!window.firstLoad && String(resource).endsWith("/changelog/notes.json")) {
        return new Promise(resolve => {
          window.firstLoad = { signal: options.signal, finish: () => resolve(new Response(null, { status: 503 })) };
        });
      }
      return fetch(resource, options);
    };
  });
  const row = changes.getByRole("option", { name: /^0\.5\.49 / });
  await row.click();
  await page.waitForFunction(() => window.firstLoad !== undefined);
  await row.press("ArrowDown");
  assert.equal(await notes.locator("h2").innerText(), "0.5.48");
  await notes.getByText("Loading versions…").waitFor();
  await close("changes");
  await page.waitForFunction(() => window.firstLoad.signal.aborted);
  await open("changes");
  await notes.getByText(/including Mubu/).waitFor();
  await page.evaluate(() => window.firstLoad.finish());
  await row.click();
  await notes.getByText(/Raycast Agents/).waitFor();
  assert.doesNotMatch(await notes.innerText(), /including Mubu/);
});

async function deferClipboard(page) {
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: {
    writeText: () => new Promise((_, reject) => { window.denyCopy = reject; }),
  }}));
}

test("What's New cannot take over text selection when a clipboard request finishes in the background", async t => {
  const { page, open, active } = await desktop(t);
  const changes = await open("changes");
  await deferClipboard(page);
  await button(changes, "Copy the 0.5.50 release notes").click();
  const main = await open("main");
  const search = main.getByRole("searchbox");
  await search.fill("Bruno");
  await page.evaluate(() => window.denyCopy(new Error("Denied")));
  await active("main");
  assert.ok(await focused(search));
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "");
  assert.equal(await changes.getByText("Select the text and copy it manually.").count(), 0);
});

test("What's New discards clipboard feedback after close, minimize or deactivation and return", async t => {
  const { page, open, close, workspace, active } = await desktop(t);
  const changes = await open("changes");
  await deferClipboard(page);
  for (const action of ["close", "minimize", "deactivate"]) {
    await button(changes, "Copy the 0.5.50 release notes").click();
    if (action === "minimize") {
      await button(changes, "Minimize What's New").click();
      await button(workspace("changes"), "What's New").click();
      await active("changes");
    } else {
      if (action === "close") await close("changes");
      else await open("main");
      await open("changes");
    }
    await changes.getByRole("heading", { name: "Fixed" }).evaluate(node => {
      window.getSelection().selectAllChildren(node);
      window.denyCopy(new Error("Denied"));
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => window.getSelection().toString()), "Fixed", action);
    assert.equal(await changes.getByRole("textbox").count(), 0, action);
  }
});

test("What's New leaves keyboard focus where the user moved it before clipboard denial", async t => {
  const { page, open } = await desktop(t);
  const changes = await open("changes");
  await deferClipboard(page);
  const manual = changes.getByRole("textbox");
  const current = changes.getByRole("option", { name: /0\.5\.50/ });
  await button(changes, "Copy the 0.5.50 release notes").press("Enter");
  await page.keyboard.press("Shift+Tab");
  assert.ok(await focused(current));
  await page.evaluate(() => window.denyCopy(new Error("Denied")));
  await manual.waitFor();
  assert.ok(await focused(current));
  await page.keyboard.press("ArrowDown");
  assert.equal(await changes.locator("h2").innerText(), "0.5.49");
  await button(changes, "Copy the 0.5.49 release notes").press("Enter");
  const credit = page.locator(".glass-credit");
  await credit.focus();
  await page.evaluate(() => window.denyCopy(new Error("Denied")));
  await manual.waitFor();
  assert.ok(await focused(credit));
  assert.match(await manual.inputValue(), /Raycast Agents/);
});

test("What's New selects the full manual text on a second denial for the same version", async t => {
  const { page, open } = await desktop(t);
  const changes = await open("changes");
  await deferClipboard(page);
  const copy = button(changes, "Copy the 0.5.50 release notes");
  const manual = changes.getByRole("textbox");
  await copy.press("Enter");
  await page.keyboard.press("Shift+Tab");
  await page.evaluate(() => window.denyCopy(new Error("Denied")));
  await manual.waitFor();
  // Safari's Tab setting can skip the button and enter the textarea.
  await copy.press("Enter");
  await page.evaluate(() => window.denyCopy(new Error("Denied again")));
  await changes.locator("textarea:focus").waitFor();
  assert.equal(await manual.evaluate(n => n.value.slice(n.selectionStart, n.selectionEnd)), await manual.inputValue());
  await manual.press("Escape");
  assert.ok(await focused(copy));
});

test("What's New preserves a new text selection made while permission is pending", async t => {
  const { page, open } = await desktop(t);
  const changes = await open("changes");
  await deferClipboard(page);
  await button(changes, "Copy the 0.5.50 release notes").press("Enter");
  await changes.getByRole("heading", { name: "Fixed" }).evaluate(node => {
    window.getSelection().selectAllChildren(node);
    window.denyCopy(new Error("Denied"));
  });
  await changes.getByRole("textbox").waitFor();
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "Fixed");
  assert.equal(await focused(changes.getByRole("textbox")), false);
});

test("only matching example requests are exported, clearing them preserves downloads", async t => {
  const { page, open, panel, start, row, frame } = await desktop(t, { acceptDownloads: true, clock: true });
  await start("Bruno");
  await page.clock.fastForward(5000);
  await button(panel, "Rescan and check for updates").click();
  await page.clock.fastForward(1700);
  await row("IINA").or(panel.locator(".pd-show-failed")).first().waitFor();
  const network = await open("network");
  const tab = name => radio(network.locator(".dg-toolbar"), name).check();
  const entries = network.locator(".pd-history-entry");
  assert.equal(await entries.count(), 1);
  assert.match(await entries.innerText(), /Bruno/);
  const total = await network.locator(".pd-months strong").first().innerText();
  assert.notEqual(total, "0 MB");
  await tab("Requests");
  const problems = button(network, "Problems");
  await problems.click();
  assert.match(await entries.innerText(), /IINA/);
  await problems.click();
  // Clicking Code filters to that specific app, even though OpenCode
  // matches the same text when using the free-form search.
  await network.getByRole("searchbox").fill("code");
  assert.equal(await entries.count(), 2);
  await entries.first().click();
  assert.equal(await entries.count(), 1);
  const [file] = await Promise.all([page.waitForEvent("download"), button(network, "Export JSON").click()]);
  assert.equal(file.suggestedFilename(), "duo-requests.ndjson");
  const result = JSON.parse(await readFile(await file.path(), "utf8"));
  assert.deepEqual(Object.keys(result).sort(), ["app", "megabytes", "source", "status", "version"]);
  assert.match(result.app, /^example\.duo\.(open)?code$/);
  assert.equal(result.status, "Revalidated");
  await file.delete();
  await tab("Events");
  await network.getByText("No automatic update activity yet.").waitFor();
  await tab("Requests");
  const discard = button(network, "Discard every recorded event and total");
  await discard.click();
  await page.keyboard.press("Escape");
  assert.equal(await entries.count(), 1);
  await discard.click();
  await frame("network").getByRole("alertdialog").getByRole("button", { name: "Discard", exact: true }).click();
  await network.getByText("Nothing recorded yet").waitFor();
  assert.ok(await discard.isDisabled());
  await tab("Downloads");
  assert.equal(await network.locator(".pd-months strong").first().innerText(), total);
  await start("Bitwarden");
  await page.clock.fastForward(5500);
  await open("network");
  await tab("Requests");
  assert.equal(await entries.count(), 1);
  assert.match(await entries.innerText(), /Bitwarden/);
});

test("narrowing Requests to the second match preserves keyboard focus and window shortcuts", async t => {
  const { page, panel, open, active } = await desktop(t, { clock: true });
  await button(panel, "Rescan and check for updates").click();
  await page.clock.fastForward(1700);
  await open("main");
  const network = await open("network");
  await radio(network, "Requests").check();
  await network.getByRole("searchbox").fill("code");
  const entries = network.locator(".pd-history-entry");
  assert.equal(await entries.count(), 2);
  const expected = await entries.last().innerText();
  await entries.last().press("Enter");
  assert.equal(await entries.innerText(), expected);
  assert.ok(await focused(entries));
  await page.keyboard.press("F6");
  await active("main");
});

test("filtering two scans with identical wall times keeps exactly the matching requests", async t => {
  const { page, open, panel } = await desktop(t, { clock: true });
  const fixed = new Date(await page.evaluate(() => Date.now() + 200));
  await page.clock.pauseAt(fixed);
  for (let i = 0; i < 2; i++) {
    await page.clock.setSystemTime(fixed);
    await button(panel, "Rescan and check for updates").click();
    await page.clock.fastForward(1700);
  }
  await page.clock.resume();
  const network = await open("network");
  await radio(network, "Requests").check();
  const entries = network.locator(".pd-history-entry");
  assert.equal(await entries.count(), 42);
  const search = network.getByRole("searchbox");
  await search.fill("code");
  assert.equal(await entries.count(), 4);
  await search.fill("Bruno");
  assert.equal(await entries.count(), 2);
  await search.fill("unmatched-example");
  assert.equal(await entries.count(), 0);
  await search.press("Escape");
  assert.equal(await entries.count(), 42);
});

test("a failed transfer opens an editable local report from both the row and Diagnostics", async t => {
  const { page, start, row, open, close, frame, active } = await desktop(t);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await start("Handy");
  await button(row("Handy"), "Retry").waitFor();
  await row("Handy").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Report this problem…" }).click();
  await active("report");
  const report = frame("report");
  const draft = report.getByRole("textbox");
  assert.match(await draft.inputValue(), /Handy.*GitHub/);
  await draft.fill("Sample draft");
  await button(report, "Minimize Report a Problem").click();
  await page.locator('[data-window="report"] .pd-restore').click();
  assert.equal(await draft.inputValue(), "Sample draft");
  await button(report, "Copy Report").click();
  await report.getByText("Select the text and copy it manually.").waitFor();
  assert.ok(await focused(draft));
  await close("report");
  const settings = await open("settings");
  await option(settings, "Diagnostics").click();
  await button(settings, "Report this problem…").click();
  await active("report");
  assert.doesNotMatch(await draft.inputValue(), /Sample draft/);
  assert.match(await draft.inputValue(), /Handy/);
  await button(report, "Cancel").click();
  await active("settings");
});

test("quit and relaunch affect only the demo and retain session preferences", async t => {
  const { open, quit, page, root, menu, restart } = await desktop(t);
  const settings = await open("settings");
  const launch = settings.locator("[data-setting=launchAtLogin] input");
  await launch.check();
  await open("releases");
  await quit();
  assert.ok(await focused(restart));
  assert.equal(await root.locator(".pd-workspace").count(), 0);
  assert.equal(await menu.count(), 0);
  // A dismissed demo leaves these keys to the host browser. Dispatching
  // cancelable events lets us check delegation without moving into its UI.
  for (const key of [{ key: "F6" }, { key: "f", metaKey: true }, { key: ",", ctrlKey: true }]) {
    const allowed = await restart.evaluate((node, init) =>
      node.dispatchEvent(new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true })), key);
    assert.ok(allowed, key.key);
  }
  await restart.press("Enter");
  await menu.waitFor();
  assert.equal(await menu.getAttribute("aria-expanded"), "true");
  await open("settings");
  assert.ok(await launch.isChecked());
  await page.reload();
  await root.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
  await open("settings");
  assert.ok(!await launch.isChecked());
});

test("manual installs can finish while quit confirmation is open, dismiss, wait and then relaunch", async t => {
  const { page, quit, row, restart, start, dialog, panel } = await desktop(t, { clock: true });
  await start("Bruno");
  await quit();
  await dialog.getByText("Bruno is installing.").waitFor();
  assert.equal(await button(dialog, "Stop Automatic Updates and Quit").count(), 0);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await quit();
  await page.clock.fastForward(5000);
  assert.ok(await dialog.isVisible());
  await button(dialog, "Don’t Quit").click();
  await start("Bitwarden");
  await quit();
  await button(dialog, "Quit When Done").click();
  await dialog.getByText(/DuoUpdater will quit/).waitFor();
  assert.ok(await restart.isHidden());
  await page.clock.fastForward(6000);
  await restart.click();
  await panel.getByRole("checkbox").check();
  for (const name of ["Bruno", "Bitwarden"]) {
    assert.equal(await row(name).locator(".pd-row-button").count(), 0);
    await row(name).waitFor();
  }
});

test("quit guards command-line and Xcode work even after closing Settings", async t => {
  const { page, open, close, quit, dialog, restart, panel } = await desktop(t, { clock: true });
  const settings = await open("settings");
  await option(settings, "Xcode").click();
  await button(settings, "Sign In & Install").first().click();
  await button(settings, "Use sample").click();
  await button(settings, "Cancel download").waitFor();
  await close("settings");
  const main = await open("main");
  await main.getByRole("tab", { name: /CLI/ }).click();
  await button(main, "Update").click();
  await quit();
  const title = await dialog.locator("h2").innerText();
  assert.match(title, /Homebrew/);
  assert.match(title, /Xcode/);
  await button(dialog, "Quit When Done").click();
  await page.clock.fastForward(2600);
  assert.ok(await restart.isHidden());
  await page.clock.fastForward(4500);
  await restart.click();
  assert.match(await panel.locator(".pd-cli").innerText(), /17 updates/);
  await open("settings");
  await option(settings, "Xcode").click();
  await button(settings, "Open").first().waitFor();
});

async function scheduleDemo(context, { excludeBruno = true } = {}) {
  const { open, close } = context;
  const settings = await open("settings");
  await settings.locator("[data-setting=checkFrequency]").getByRole("combobox").click();
  await option(settings, "Every 5 minutes").click();
  await option(settings, "Automatic Updates").click();
  await settings.getByRole("checkbox", { name: "Automatically update apps" }).check();
  await button(settings, "Turn On Backups").click();
  if (excludeBruno) {
    await settings.getByRole("combobox", { name: "Automatic updates for Bruno" }).click();
    await option(settings, "Never").click();
  }
  await close("settings");
}

test("only a scheduled pass enqueues automatic work, honoring Never and manual-only apps", async t => {
  const context = await desktop(t, { clock: true });
  const { page, expose, panel, row, open } = context;
  await scheduleDemo(context);
  await expose();
  await button(panel, "Rescan and check for updates").click();
  await page.clock.fastForward(1700);
  assert.equal(await button(panel, "Cancel All").count(), 0);
  await page.clock.fastForward(301_000);
  await page.clock.fastForward(1600);
  await button(panel, "Cancel All").waitFor();
  assert.equal(await button(row("Bruno"), "Update").count(), 1);
  for (let i = 0; i < 7; i++) await page.clock.fastForward(8000);
  const network = await open("network");
  await radio(network, "Events").check();
  const events = network.locator(".pd-history-entry");
  assert.ok(await events.count() > 3);
  const log = await network.locator(".pd-history-list").innerText();
  assert.doesNotMatch(log, /Bruno|LocalSend/);
  assert.match(log, /Bitwarden/);
  assert.match(log, /Failed/);
  const main = await open("main");
  await main.getByRole("tab", { name: /Restore/ }).click();
  await main.locator(".dg-source-row").filter({ hasText: "Bitwarden" }).waitFor();
});

test("a change to manual mode during a scheduled check prevents automatic installs", async t => {
  const context = await desktop(t, { clock: true });
  const { page, open, expose, panel } = context;
  await scheduleDemo(context);
  const settings = await open("settings");
  await option(settings, "General").click();
  const picker = settings.locator("[data-setting=checkFrequency]").getByRole("combobox");
  await picker.click();
  await page.clock.fastForward(301_000);
  await option(settings, "Only when I check").click();
  await page.clock.fastForward(5000);
  await expose();
  assert.equal(await button(panel, "Cancel All").count(), 0);
  await page.clock.fastForward(600_000);
  const network = await open("network");
  await radio(network, "Events").check();
  await network.getByText("No automatic update activity yet.").waitFor();
  await radio(network, "Requests").check();
  assert.equal(await network.locator(".pd-history-entry").count(), 21);
});

for (const task of ["Xcode", "Homebrew"]) {
  test("a scan finishing inside Quit records its results without starting more work · " + task, async t => {
    const context = await desktop(t, { clock: true });
    const { page, open, panel, expose, quit, dialog, restart } = context;
    await scheduleDemo(context);
    const frame = await open(task === "Xcode" ? "settings" : "main");
    if (task === "Xcode") {
      await option(frame, "Xcode").click();
      await button(frame, "Sign In & Install").first().click();
    } else {
      await frame.getByRole("tab", { name: /CLI/ }).click();
    }
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 200)));
    await page.clock.fastForward(301_000);
    await button(frame, task === "Xcode" ? "Use sample" : "Update").click();
    await expose();
    await panel.getByText(/Checking 21 apps/).waitFor();
    await quit();
    assert.match(await dialog.locator("h2").innerText(), new RegExp(task));
    await page.clock.fastForward(1800);
    await button(dialog, "Quit When Done").click();
    await page.clock.fastForward(6000);
    assert.ok(await restart.isVisible());
    await page.clock.resume();
    await restart.click();
    const network = await open("network");
    await radio(network, "Events").check();
    await network.getByText("No automatic update activity yet.").waitFor();
    await radio(network, "Requests").check();
    assert.equal(await network.locator(".pd-history-entry").count(), 21);
  });
}

test("a restore prompt cannot switch to the backup created by a scheduled update", async t => {
  const context = await desktop(t, { clock: true });
  const { page, open, dialog } = context;
  await scheduleDemo(context, { excludeBruno: false });
  const main = await open("main");
  await main.getByRole("tab", { name: /Restore/ }).click();
  await main.locator(".dg-source-row").filter({ hasText: "Bruno" }).click();
  await button(main, "Restore 4.0.0").click();
  assert.match(await dialog.locator("h2").innerText(), /4\.0\.0/);
  await page.clock.fastForward(301_000);
  await page.clock.fastForward(1700);
  assert.ok(await button(dialog, "Restore").isDisabled());
  for (let i = 0; i < 6; i++) await page.clock.fastForward(7000);
  assert.ok(await dialog.isHidden());
  const replacement = button(main, "Restore 4.1.0");
  assert.ok(await focused(replacement));
  await replacement.press("Enter");
  assert.match(await dialog.locator("h2").innerText(), /4\.1\.0/);
  await button(dialog, "Cancel").click();
  assert.match(await main.locator(".wb-diff").innerText(), /4\.2\.1/);
});

test("stopping automatic work cancels the queue but keeps the installing job until it finishes", async t => {
  const context = await desktop(t, { clock: true });
  const { page, quit, dialog, restart, open, expose, panel } = context;
  await scheduleDemo(context);
  await expose();
  // Advance the scheduled check and enter Installing without depending
  // on the time it takes to render the quit menu.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 200)));
  await page.clock.fastForward(301_000);
  await page.clock.fastForward(1600);
  await button(panel, "Cancel All").waitFor();
  await page.clock.fastForward(3300);
  await panel.getByText("Installing", { exact: true }).first().waitFor();
  await quit();
  await button(dialog, "Stop Automatic Updates and Quit").click();
  assert.ok(await restart.isHidden());
  await page.clock.fastForward(6000);
  await page.clock.resume();
  await restart.click();
  const network = await open("network");
  await radio(network, "Events").check();
  const events = network.locator(".pd-history-list");
  await events.getByText("Cancelled", { exact: true }).first().waitFor();
  await events.getByText("Updated", { exact: true }).first().waitFor();
});

test("background checks follow each host's schedule before Remote is opened", async t => {
  const { page, open, close } = await desktop(t, { clock: true });
  const settings = await open("settings");
  await settings.locator("[data-setting=checkFrequency]").getByRole("combobox").click();
  await option(settings, "Every 5 minutes").click();
  await option(settings, "Remote Hosts").click();
  async function add(name, background) {
    await button(settings, "Add Host…").click();
    const sheet = settings.getByRole("dialog", { name: "Add Host" });
    await sheet.getByRole("textbox", { name: "Host", exact: true }).fill(name);
    await sheet.getByRole("checkbox").setChecked(background);
    await button(sheet, "Test Connection").click();
    await button(sheet, "Install Remote CLI").click();
    await button(settings.getByRole("alertdialog"), "Install Remote CLI").click();
    await sheet.getByText(/· Verified/).waitFor();
    await button(sheet, "Add Host").click();
    await sheet.waitFor({ state: "hidden" });
  }
  await add("studio.example", true);
  await add("workshop.example", false);
  await close("settings");
  await page.clock.fastForward(301_000);
  await page.clock.fastForward(2000);
  const main = await open("main");
  await main.getByRole("tab", { name: /Remote/ }).click();
  const search = main.getByRole("searchbox");
  await search.fill("studio");
  const checked = main.getByText("Last checked");
  await checked.waitFor();
  await search.fill("workshop");
  assert.equal(await checked.count(), 0);
  await button(main, "Check all remote hosts").click();
  await checked.waitFor();
  const network = await open("network");
  await radio(network, "Requests").check();
  const entries = network.locator(".pd-history-list");
  assert.doesNotMatch(await entries.innerText(), /studio\.example|workshop\.example/);
});

for (const reducedMotion of ["reduce", "no-preference"]) {
  test("relaunching from Diagnostics waits and returns focus to General · " + reducedMotion, async t => {
    const { page, open, active, start, dialog, root } = await desktop(t, { clock: true, reducedMotion });
    await open("changes");
    const settings = await open("settings");
    await option(settings, "Diagnostics").click();
    await start("Bruno");
    await open("settings");
    await button(settings, "Relaunch DuoUpdater").click();
    await button(dialog, "Relaunch DuoUpdater").click();
    await dialog.getByText("Bruno is installing.").waitFor();
    await button(dialog, "Quit When Done").click();
    await page.clock.fastForward(6000);
    await active("settings");
    await settings.locator(".dg-toolbar").getByText("General").waitFor();
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await settings.evaluate(node => node.contains(document.activeElement)));
    await page.keyboard.press("Control+f");
    assert.ok(await focused(settings.getByRole("searchbox")));
    assert.equal(await root.locator('.pd-workspace[data-state="open"]').count(), 1);
  });
}

test("the visible download meters agree and unmount after a jump to the end", async t => {
  const { page, open, start, row, panel } = await desktop(t, { clock: true });
  const main = await open("main");
  await main.getByRole("searchbox").fill("Bruno");
  await start("Bruno");
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 250)));
  await page.clock.fastForward(550);
  const meter = row("Bruno").getByRole("progressbar");
  const side = main.locator(".dg-source-row").getByRole("progressbar");
  async function percent() {
    const value = Number(await meter.getAttribute("aria-valuenow"));
    assert.ok(value > 0 && value < 100);
    assert.equal(Number(await side.getAttribute("aria-valuenow")), value);
    return value;
  }
  const first = await percent();
  await page.clock.fastForward(500);
  assert.ok(await percent() > first);
  await page.clock.fastForward(7500);
  assert.equal(await panel.getByRole("progressbar").count(), 0);
  assert.equal(await main.getByRole("progressbar").count(), 0);
  assert.match(await main.locator(".wb-summary").innerText(), /4.2.1/);
});

test("a modal owns shortcuts and returns focus after a motion-enabled quit", async t => {
  const { page, start, dialog, quit, restart, root, menu } = await desktop(t, { reducedMotion: "no-preference" });
  await start("Bruno");
  await quit();
  await button(dialog, "Don’t Quit").press("Control+,");
  await page.keyboard.press("F6");
  assert.equal(await root.locator(".pd-workspace").count(), 0);
  assert.ok(await dialog.isVisible());
  await button(dialog, "Quit When Done").press("Enter");
  await restart.waitFor();
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await focused(restart));
  await restart.press("Space");
  assert.ok(await focused(menu));
});
