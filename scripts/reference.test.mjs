import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { demoPage, sitePage } from "./demo-browser.mjs";

const languages = Object.keys(JSON.parse(readFileSync(new URL("../content/settings-strings.json", import.meta.url), "utf8")));
const releases = "https://github.com/jizhi0v0/duo-updater/releases/";

async function checkDownload(page) {
  const button = page.locator(".cta .button").first();
  assert.ok(await button.isVisible());
  const url = await button.getAttribute("href");
  assert.ok(url.startsWith(releases));
  if (process.env.EXPECT_RELEASE_FALLBACK === "1") assert.equal(url, releases + "latest");
  else assert.match(url.slice(releases.length), /^(latest|download\/[^/]+\/[^/]+-macos\.zip)$/);
}

for (const language of languages) {
  test("home and Playground preserve the language · " + language, async t => {
    const home = language === "en" ? "/" : "/" + language;
    const editor = (language === "en" ? "" : home) + "/duoglass";
    const { page } = await demoPage(t, {}, home);
    assert.equal((await page.locator("html").getAttribute("lang")).toLowerCase(), language);
    await checkDownload(page);
    const editorLoaded = await page.evaluate(() => performance.getEntriesByType("resource")
      .some(entry => /\/duoglass\/.*\.(js|css)(\?|$)/.test(entry.name)));
    assert.equal(editorLoaded, false);

    const credit = page.locator(".glass-credit");
    assert.equal(await credit.getAttribute("href"), editor);
    await credit.click();
    const back = page.getByRole("link", { name: "Back to DuoUpdater" });
    await back.waitFor();
    assert.equal(new URL(page.url()).pathname, editor);
    assert.equal(await back.getAttribute("href"), home);

    // A stale standalone bundle can load successfully but lack controls
    // that the matching package already ships.
    await page.getByRole("button", { name: "Components", exact: true }).click();
    await page.getByRole("searchbox", { name: "Find a component" }).fill("useWindowStack");
    await page.getByRole("option", { name: "Window stack" }).click();
    await page.getByText("Import useWindowStack", { exact: true }).click();
    assert.match(await page.locator(".component-imports code").innerText(), /@duoupdater\/glass\/desktop/);
    const sample = page.locator(".stack-sample");
    await sample.getByRole("button", { name: "Notes", exact: true }).click();
    assert.equal(await sample.locator("output").innerText(), "Front · Notes");
    await back.click();
    await page.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
    assert.equal(new URL(page.url()).pathname, home);
    await checkDownload(page);
  });
}

async function checkStaticView(page, scheme, javaScriptEnabled = true) {
  const image = page.locator(".menu-bar-shot img.shot-narrow");
  await image.waitFor();
  await image.scrollIntoViewIfNeeded();
  // With scripts disabled Firefox loads the image eagerly but does not
  // resolve the page's decode() promise.
  if (javaScriptEnabled) {
    // During a resize Firefox can decode the previous source while a new
    // size of the same illustration is still downloading.
    await page.waitForFunction(scheme => {
      const node = document.querySelector(".menu-bar-shot img.shot-narrow");
      return node.complete && node.currentSrc.includes("menu-" + scheme);
    }, scheme);
    await image.evaluate(node => node.decode());
  } else await page.waitForLoadState("load");
  const shot = await image.evaluate(node => ({
    url: node.currentSrc, loaded: node.complete && node.naturalWidth > 0 && node.naturalHeight > 0,
    ratio: node.width / node.height, reserved: Number(node.getAttribute("width")) / Number(node.getAttribute("height")),
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  assert.ok(shot.loaded);
  assert.ok(shot.url.includes("menu-" + scheme));
  assert.ok(Math.abs(shot.ratio - shot.reserved) < .005);
  assert.equal(shot.overflow, 0);
  assert.ok(await page.locator(".pd-desktop").isHidden());
  assert.ok(await page.locator(".glass-credit").isHidden());
  await checkDownload(page);
}

test("a cold phone visit loads one matching illustration and survives rotation", async t => {
  const page = await sitePage(t, {
    viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: "dark",
  }, "/de");
  await checkStaticView(page, "dark");
  const resources = await page.evaluate(() => performance.getEntriesByType("resource").map(entry => entry.name));
  assert.ok(!resources.some(url => /menu-light|golden-gate/.test(url)));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.emulateMedia({ colorScheme: "light" });
  await checkStaticView(page, "light");
  await page.setViewportSize({ width: 320, height: 640 });
  await checkStaticView(page, "light");
});

test("the illustration and primary download work without scripts", async t => {
  const page = await sitePage(t, { javaScriptEnabled: false, colorScheme: "dark" });
  await checkStaticView(page, "dark", false);
});
