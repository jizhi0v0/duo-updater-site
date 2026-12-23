// Copies the things this site does not own — the changelog and its
// translations, and the screenshots — out of the app repository and into
// version control here.
//
// Deliberately a copy rather than a build-time fetch: CHANGELOG.md is the single
// source of truth for release notes (the app repo's publish script reads the
// same file), and a deploy should never be able to fail, or silently ship
// different prose, because GitHub's raw CDN was lagging or rate-limiting.
// Run `npm run sync` after a release, then commit what changed.

import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const siteRoot = resolve(here, "..");
const appRepo = resolve(process.env.APP_REPO ?? join(siteRoot, "..", "duo-updater"));

const SCREENSHOTS = [
  "menu-bar.png",
  "changelog.png",
  "cli.png",
  "settings.png",
  "release-log-timeline.png",
  "xcode.png",
];

// The app's own icon, used as this site's favicon and as the face of the
// Open Graph card. Copied for the same reason as everything else here: a deploy
// must not depend on a sibling checkout being present.
// The app's source is an Icon Composer document, so each size is rendered with
// Xcode's ictool (macOS, Default appearance) and padded to the macOS icon grid:
// the shape fills 824 of every 1024 pixels, as the flat PNGs used to.
const ICON_SOURCE = "App/Resources/AppIcon.icon";
const ICTOOL =
  process.env.ICTOOL ??
  "/Applications/Xcode.app/Contents/Applications/Icon Composer.app/Contents/Executables/ictool";
// At favicon and header sizes the full icon stops reading as a cat: the ears
// merge into the refresh arrow above them. Those sizes use the head alone,
// rendered from the same document with the arrow-and-body group left out and
// the rest scaled up. The home-screen icon and the Open Graph card keep the
// whole design.
const ICON_RING_GROUP = "Ring";
const ICON_HEAD_POSITION = { scale: 1.55, "translation-in-points": [0, 20] };
const ICONS = [
  { size: 256, head: true, to: "app/icon.png" },
  { size: 1024, head: false, to: "app/apple-icon.png" },
  { size: 512, head: false, to: "assets/icon.png" },
];
const SVG_ICON = "app/icon.svg";
const SVG_ICON_SIZE = 64;

if (!existsSync(join(appRepo, "CHANGELOG.md"))) {
  console.error(`✗ no CHANGELOG.md under ${appRepo}`);
  console.error("  Set APP_REPO to the duo-updater checkout if it lives elsewhere.");
  process.exit(1);
}

/** Release-version compare; prereleases sort before their final release. */
function compareVersions(a, b) {
  const [coreA, preA] = a.split("-", 2);
  const [coreB, preB] = b.split("-", 2);
  const pa = coreA.split(".").map(Number);
  const pb = coreB.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  if (preA === preB) return 0;
  if (preA === undefined) return 1;
  if (preB === undefined) return -1;
  const qa = preA.split(".");
  const qb = preB.split(".");
  for (let i = 0; i < Math.max(qa.length, qb.length); i += 1) {
    const x = qa[i];
    const y = qb[i];
    if (x === y) continue;
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const numericX = /^\d+$/.test(x);
    const numericY = /^\d+$/.test(y);
    if (numericX && numericY) return Number(x) < Number(y) ? -1 : 1;
    if (numericX !== numericY) return numericX ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

// CHANGELOG.md is written ahead of the release — the section for the version
// being prepared is added as the work lands, and `scripts/publish-release.sh`
// reads it when that version actually ships. Copying the file wholesale
// therefore published unreleased notes: the site would describe a version
// nobody could download yet.
//
// The tags are the release record, and they are already in this checkout, so
// this needs no network. Note the filter is "newer than the newest tag", not
// "has a tag": the first 21 sections predate the public repository and have no
// tag, and dropping those would throw away most of the history.
function latestReleasedVersion() {
  const out = execFileSync("git", ["-C", appRepo, "tag", "--list"], {
    encoding: "utf8",
  });
  const versions = out.split("\n")
    .map((tag) => tag.trim().replace(/^v/, ""))
    .filter((version) => /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version));
  // Git's version sort can put a beta ahead of the final release of the same version.
  const newest = versions.reduce((latest, version) =>
    latest === null || compareVersions(version, latest) > 0 ? version : latest, null);
  if (!newest) {
    console.error(`✗ no release version tags in ${appRepo} — cannot tell which versions shipped.`);
    console.error("  Run `git fetch --tags` there, then try again.");
    process.exit(1);
  }
  return newest;
}

const released = latestReleasedVersion();
const SECTION = /^## +(\S+) *$/gm;

// Sections run newest-first, so anything unreleased sits at the top. Keep the
// preamble, then resume at the first section that has actually shipped —
// slicing at the unreleased section instead would keep the preamble and throw
// away every release below it.
function withoutUnreleased(source) {
  const starts = [...source.matchAll(SECTION)].map((m) => ({ version: m[1], at: m.index }));
  const unreleased = starts.filter((s) => compareVersions(s.version, released) > 0);
  const firstReleased = starts.find((s) => compareVersions(s.version, released) <= 0);
  const text = unreleased.length && firstReleased
    ? source.slice(0, starts[0].at) + source.slice(firstReleased.at)
    : source;
  return { text, unreleased: unreleased.map((u) => u.version) };
}

async function syncChangelog(from, to) {
  const { text, unreleased } = withoutUnreleased(await readFile(join(appRepo, from), "utf8"));
  await mkdir(dirname(join(siteRoot, to)), { recursive: true });
  await writeFile(join(siteRoot, to), text);
  const count = [...text.matchAll(SECTION)].length;
  console.log(`→ ${to} (${count} sections, through ${released})`);
  if (unreleased.length) {
    console.log(`  held back ${unreleased.length} unreleased: ${unreleased.join(", ")}`);
  }
}

// The demo snapshot also needs the curated apps, CLI and Homebrew on this Mac.
if (process.argv.includes("--demo")) {
  const { syncDemo } = await import("./sync-demo.mjs");
  await syncDemo({ appRepo, siteRoot, selfVersion: released });
}

await syncChangelog("CHANGELOG.md", "content/changelog.md");

// The app adds dates to the published history after a release ships. Source
// headings, Git tags and the date of this sync do not carry that information.
const history = join(appRepo, "changelog", "published", "en.md");
if (existsSync(history)) {
  const source = await readFile(history, "utf8");
  const dates = Object.fromEntries(
    [...source.matchAll(/^##[ \t]+\[([0-9][0-9A-Za-z.-]*)\] - (\d{4}-\d{2}-\d{2})[ \t]*$/gm)]
      .filter(([, version]) => compareVersions(version, released) <= 0)
      .map(([, version, date]) => [version, date]),
  );
  await writeFile(join(siteRoot, "content/release-dates.json"), JSON.stringify(dates, null, 2) + "\n");
  console.log(`→ content/release-dates.json (${Object.keys(dates).length} dates)`);
} else {
  console.warn("No published changelog in the app checkout. Keeping the existing release dates.");
}

// The translations the app's own What's New window reads: each covers the
// recent versions, and older ones fall back to English — on this site too
// (lib/changelog.ts). File names are the app's language codes (`zh-Hans.md`,
// `pt-BR.md`); here they are stored under the site's lowercase locale ids.
for (const locale of ["de", "es", "fr", "it", "ja", "pt-BR", "ru", "tr", "zh-Hans", "zh-Hant"]) {
  const from = join("changelog", `${locale}.md`);
  if (!existsSync(join(appRepo, from))) {
    console.error(`✗ missing translated changelog: ${join(appRepo, from)}`);
    process.exit(1);
  }
  await syncChangelog(from, join("content", "changelog", `${locale.toLowerCase()}.md`));
}

await mkdir(join(siteRoot, "public", "screenshots"), { recursive: true });
for (const name of SCREENSHOTS) {
  const from = join(appRepo, "assets", name);
  if (!existsSync(from)) {
    console.error(`✗ missing screenshot: ${from}`);
    process.exit(1);
  }
  await cp(from, join(siteRoot, "public", "screenshots", name));
  console.log(`→ public/screenshots/${name}`);
}

const iconSource = join(appRepo, ICON_SOURCE);
if (!existsSync(iconSource)) {
  console.error(`✗ missing icon: ${iconSource}`);
  process.exit(1);
}
if (!existsSync(ICTOOL)) {
  console.error(`✗ no ictool at ${ICTOOL}`);
  console.error("  Install Xcode, or set ICTOOL to Icon Composer's ictool.");
  process.exit(1);
}
const scratch = await mkdtemp(join(tmpdir(), "duo-icon-"));
const headSource = join(scratch, "Head.icon");
await cp(iconSource, headSource, { recursive: true });
{
  const manifest = join(headSource, "icon.json");
  const doc = JSON.parse(await readFile(manifest, "utf8"));
  const kept = doc.groups.filter((group) => group.name !== ICON_RING_GROUP);
  if (kept.length === doc.groups.length) {
    console.error(`✗ ${ICON_SOURCE} has no "${ICON_RING_GROUP}" group to leave out of the small icon`);
    process.exit(1);
  }
  doc.groups = kept.map((group) => ({ ...group, position: ICON_HEAD_POSITION }));
  await writeFile(manifest, JSON.stringify(doc, null, 2));
}

function renderIcon(source, rendition, size, out) {
  const shape = String(Math.round((size * 824) / 1024));
  execFileSync(ICTOOL, [
    source, "--export-image", "--output-file", out,
    "--platform", "macOS", "--rendition", rendition,
    "--width", shape, "--height", shape, "--scale", "1",
  ], { stdio: ["ignore", "ignore", "inherit"] });
  execFileSync("sips", ["-p", String(size), String(size), out], { stdio: "ignore" });
}

for (const { size, head, to } of ICONS) {
  const out = join(siteRoot, to);
  await mkdir(dirname(out), { recursive: true });
  renderIcon(head ? headSource : iconSource, "Default", size, out);
  console.log(`→ ${to}`);
}

// The tab and header icon follows the reader's light or dark appearance, as
// the app's icon does in the Dock: an SVG holding both renditions of the head,
// switched by prefers-color-scheme. icon.png stays for browsers and crawlers
// without SVG.
const [light, dark] = await Promise.all(
  ["Default", "Dark"].map(async (rendition) => {
    const out = join(scratch, `${rendition}.png`);
    renderIcon(headSource, rendition, SVG_ICON_SIZE, out);
    return (await readFile(out)).toString("base64");
  }),
);
await rm(scratch, { recursive: true, force: true });
const n = SVG_ICON_SIZE;
await writeFile(
  join(siteRoot, SVG_ICON),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}">` +
    `<style>.d{display:none}@media (prefers-color-scheme:dark){.l{display:none}.d{display:inline}}</style>` +
    `<image class="l" width="${n}" height="${n}" href="data:image/png;base64,${light}"/>` +
    `<image class="d" width="${n}" height="${n}" href="data:image/png;base64,${dark}"/>` +
    `</svg>\n`,
);
console.log(`→ ${SVG_ICON}`);
