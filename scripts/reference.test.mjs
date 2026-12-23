import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { demoPage } from "./demo-browser.mjs";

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
    await page.getByRole("option", { name: "Window stack" }).click();
    const sample = page.locator(".stack-sample");
    await sample.getByRole("button", { name: "Notes", exact: true }).click();
    assert.equal(await sample.locator("output").innerText(), "Front · Notes");
    await back.click();
    await page.locator(".pd-boot[data-phase=ready]").waitFor({ state: "attached" });
    assert.equal(new URL(page.url()).pathname, home);
    await checkDownload(page);
  });
}

async function checkStaticView(page, { javaScriptEnabled }) {
  const image = page.locator(".menu-bar-shot img.shot-narrow");
  await image.waitFor();
  await image.scrollIntoViewIfNeeded();
  // With scripts disabled Firefox loads the image eagerly but does not
  // resolve the page's decode() promise.
  if (javaScriptEnabled) await image.evaluate(node => node.decode());
  else await page.waitForLoadState("load");
  assert.ok(await image.evaluate(node => node.complete && node.naturalWidth > 0 && node.naturalHeight > 0));
  assert.ok(await page.locator(".pd-desktop").isHidden());
  assert.ok(await page.locator(".glass-credit").isHidden());
  await checkDownload(page);
}

test("small screens and pages without JavaScript keep the screenshot and download", async t => {
  const { page } = await demoPage(t);
  await page.setViewportSize({ width: 390, height: 800 });
  await checkStaticView(page, { javaScriptEnabled: true });
  const plain = await page.context().browser().newPage({ javaScriptEnabled: false });
  t.after(() => plain.close());
  await plain.goto(page.url(), { waitUntil: "domcontentloaded" });
  await checkStaticView(plain, { javaScriptEnabled: false });
});
