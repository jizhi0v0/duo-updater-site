// The home page builds from a checked-in demo snapshot. Refresh the curated
// app data, icons and translations together on a Mac with those apps installed.
//
// - Apps, versions and sources: `duo check --json`, the CLI built on the same
//   engine as the menu-bar app, so a row says what DuoUpdater itself said about
//   that app on the day of the sync.
// - Icons: the vendor artwork, using Finder's rendition for unframed icons
//   or bundles that only ship an asset catalog.
// - Words: the app's own string catalog, in every language it ships, plus the
//   one system string the popover borrows from SwiftUI (the empty search).
//   Nothing in the popover is translated by this site.

import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Popular open-source projects and AI apps, picked by hand. `runtime` is the
// mark the app draws beside the name; the CLI does not report it, so it is
// written here and was checked against each bundle's Frameworks folder.
// Only these names and synthetic identifiers can appear in the snapshot.
const DEMO_APPS = [
  { name: "Antigravity", runtime: "electron" },
  { name: "Bitwarden", runtime: "electron" },
  { name: "Bruno", runtime: "electron" },
  { name: "Claude", runtime: "electron" },
  { name: "Code", runtime: "electron" },
  { name: "Cursor", runtime: "electron" },
  { name: "Ghostty", runtime: "native" },
  { name: "Goose", runtime: "electron" },
  { name: "Handy", runtime: "tauri", example: "interrupt" },
  { name: "IINA", runtime: "native", example: "check" },
  { name: "Jan", runtime: "tauri" },
  { name: "KeePassXC", runtime: "qt" },
  { name: "Kiro", runtime: "electron" },
  { name: "LocalSend", runtime: "flutter" },
  { name: "Maccy", runtime: "native" },
  { name: "MarkEdit", runtime: "native" },
  { name: "OpenCode", runtime: "electron" },
  { name: "Raycast", runtime: "native" },
  { name: "Rectangle", runtime: "native" },
  { name: "RustDesk", runtime: "flutter" },
  { name: "UTM", runtime: "native" },
];

// The keys the popover shows, as the app's catalog spells them. A key missing
// from the catalog — renamed in the app — fails the sync rather than leaving
// English on a translated page.
const APP_STRINGS = [
  "Update",
  "Update All",
  "Cancel All",
  "Cancel update",
  "Cancel queued update",
  "Installing — can’t cancel now",
  "Finishing…",
  "By Bundle ID",
  "%@ — click for details",
  "Updated",
  "Up to date",
  "Show all",
  "Sort",
  "Name",
  "Recent",
  "Group By",
  "None",
  "Update Source",
  "Search apps",
  "Search tools",
  "Show groups",
  "Hide groups",
  "Queued",
  "Checking",
  "Verifying",
  "Extracting",
  "Installing",
  "just now",
  "%lld updates available",
  "%lld apps · up to date",
  "Checking %lld apps…",
  "%lld updates",
  "Other tools",
  "Running brew upgrade…",
  "Rescan and check for updates",
  "Settings",
  "Quit",
  "Release Log — when the apps you track shipped each version",
  "Network — what keeping these apps updated has cost, and every request behind it",
  "Open Window — release notes and settings",
  "What's New — DuoUpdater's own release notes",
  "Native",
  "A native Mac app — built straight on Apple's frameworks, not a cross-platform runtime.",
  "Built with Electron — it bundles its own copy of Chromium.",
  "Built with Tauri — a Rust app drawing into the system WebView.",
  "Built with Flutter.",
  "Built with Qt.",
  "App Update Feed",
  "Developer’s Site",
  "Other",
  "Failed",
  "Retry",
  "%lld of %lld apps not checked",
  "%lld apps could not be checked",
  "%lld more",
  "Show these apps in the list",
  "Check these apps again — the settled rows are left alone",
  "Update check failed — click to retry",
  "No updates found",
  "Some apps could not be checked — see above.",
  "Everything is up to date",
  "Toggle “Show all” to see every app.",
];

// Site locale id → the app catalog's language, and → macOS's own folder name
// for the same language in system frameworks.
export const LANGUAGES = [
  { site: "en", app: "en", system: "en" },
  { site: "de", app: "de", system: "de" },
  { site: "es", app: "es", system: "es" },
  { site: "fr", app: "fr", system: "fr" },
  { site: "it", app: "it", system: "it" },
  { site: "pt-br", app: "pt-BR", system: "pt_BR" },
  { site: "ru", app: "ru", system: "ru" },
  { site: "tr", app: "tr", system: "tr" },
  { site: "ja", app: "ja", system: "ja" },
  { site: "zh-hans", app: "zh-Hans", system: "zh_CN" },
  { site: "zh-hant", app: "zh-Hant", system: "zh_TW" },
];

const SWIFTUI_STRINGS =
  "/System/Library/Frameworks/SwiftUI.framework/Versions/A/Resources/Localizable.loctable";
const NO_RESULTS = "ContentUnavailableView_Search_Text %@";
const NO_RESULTS_HINT = "ContentUnavailableView_Search_Secondary_Text";

const ICON_PIXELS = 64;

function fail(message) {
  throw new Error(message);
}

/** "%lld" and "%@" become "{n}" and "{s}", which the page fills in. */
function placeholders(value) {
  return value.replace(/%(?:[0-9]+\$)?(?:lld|d|ld)/g, "{n}").replace(/%(?:[0-9]+\$)?@/g, "{s}");
}

export function catalogStrings(catalog, app, keys) {
  const strings = {};
  for (const [id, key] of Object.entries(keys)) {
    const entry = catalog.strings[key];
    if (!entry) fail(`the app's string catalog has no "${key}"`);
    const localized = entry.localizations?.[app];
    if (localized?.stringUnit) {
      strings[id] = placeholders(localized.stringUnit.value);
    } else if (localized?.variations?.plural) {
      strings[id] = Object.fromEntries(
        Object.entries(localized.variations.plural).map(([form, unit]) => [
          form,
          placeholders(unit.stringUnit.value),
        ]),
      );
    } else if (app === catalog.sourceLanguage) {
      // The source language stores nothing for a key that is its own text.
      strings[id] = placeholders(key);
    } else {
      fail(`"${key}" has no ${app} translation in the app's catalog`);
    }
  }
  return strings;
}

async function readCatalogStrings(appRepo) {
  const catalog = JSON.parse(await readFile(join(appRepo, "App/Resources/Localizable.xcstrings"), "utf8"));
  const system = JSON.parse(
    execFileSync("plutil", ["-convert", "json", "-o", "-", SWIFTUI_STRINGS], { encoding: "utf8" }),
  );
  const out = {};
  for (const { site, app, system: systemLang } of LANGUAGES) {
    const strings = catalogStrings(catalog, app, Object.fromEntries(APP_STRINGS.map(key => [key, key])));
    const table = system[systemLang];
    if (!table?.[NO_RESULTS] || !table?.[NO_RESULTS_HINT]) {
      fail(`SwiftUI has no ${systemLang} empty-search strings`);
    }
    strings.noResults = placeholders(table[NO_RESULTS]);
    strings.noResultsHint = table[NO_RESULTS_HINT];
    out[site] = strings;
  }
  return out;
}

// Prefer the bundle's appearance-independent .icns when it already has the
// macOS inset. Full-bleed artwork needs Finder's frame and padding, just like
// a bundle that only supplies an asset catalog.
const ICON_SCRIPT = `
ObjC.import("AppKit");
function run(argv) {
  const [path, out, size] = [argv[0], argv[1], Number(argv[2])];
  if ($.NSFileManager.defaultManager.fileExistsAtPath(out)) {
    const bitmap = $.NSBitmapImageRep.imageRepWithContentsOfFile(out);
    const inset = Math.floor(size * 0.08);
    const far = size - 1 - inset;
    const opaque = (x, y) => bitmap.colorAtXY(x, y).alphaComponent > 0.5;
    let fullBleed = false;
    for (let i = 0; i < size && !fullBleed; i++) {
      fullBleed = opaque(i, inset) || opaque(i, far) || opaque(inset, i) || opaque(far, i);
    }
    if (!fullBleed) return;
  }
  // Finder stores a user's custom folder icon in the bundle's hidden Icon+CR file.
  if ($.NSFileManager.defaultManager.fileExistsAtPath(path + "/Icon\\r")) {
    throw new Error("Restore the original Finder icon before syncing the demo.");
  }
  const image = $.NSWorkspace.sharedWorkspace.iconForFile(path);
  const rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
    null, size, size, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0);
  $.NSGraphicsContext.saveGraphicsState;
  $.NSGraphicsContext.setCurrentContext($.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep));
  image.drawInRectFromRectOperationFraction($.NSMakeRect(0, 0, size, size), $.NSZeroRect, $.NSCompositingOperationCopy, 1);
  $.NSGraphicsContext.restoreGraphicsState;
  rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $()).writeToFileAtomically(out, true);
}`;

function bundleIcns(bundlePath) {
  const info = JSON.parse(
    execFileSync("plutil", ["-convert", "json", "-o", "-", join(bundlePath, "Contents/Info.plist")], {
      encoding: "utf8",
    }),
  );
  const name = info.CFBundleIconFile;
  if (!name) return null;
  const file = join(bundlePath, "Contents/Resources", name.endsWith(".icns") ? name : `${name}.icns`);
  return existsSync(file) ? file : null;
}

function renderIcon(bundlePath, out) {
  const icns = bundleIcns(bundlePath);
  if (icns) {
    execFileSync("sips", ["-s", "format", "png", "-z", String(ICON_PIXELS), String(ICON_PIXELS), icns, "--out", out], {
      stdio: "ignore",
    });
  }
  execFileSync("osascript", ["-l", "JavaScript", "-e", ICON_SCRIPT, bundlePath, out, String(ICON_PIXELS)]);
  if (!existsSync(out)) fail(`no icon written for ${bundlePath}`);
}

function duoCheck() {
  // `check` exits 1 when anything has an update — the normal case here.
  let raw;
  try {
    raw = execFileSync("duo", ["check", "--json", "--all"], {
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
  } catch (error) {
    if (error.status !== 1 || !error.stdout) {
      fail(`duo check failed: ${error.stderr || error.message}`);
    }
    raw = error.stdout;
  }
  return raw.split("\n").filter(Boolean).map((line) => JSON.parse(line));
}

function brewJSON(...args) {
  return JSON.parse(execFileSync("brew", [...args, "--json=v2"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, HOMEBREW_NO_AUTO_UPDATE: "1" },
  }));
}

function brewUpdates() {
  const { formulae, casks } = brewJSON("outdated");
  const available = formulae.filter((formula) => !formula.pinned).length;
  const outdated = new Set(casks.filter((cask) => !cask.pinned).map((cask) => cask.name));
  if (!outdated.size) return available;

  // GUI apps have their own update rows. Include clearly app-less casks
  // (fonts, binaries, etc.). Omit opaque installers whose ownership would
  // need the app's package receipt scan.
  const installed = brewJSON("info", "--installed", "--cask");
  const packages = installed.casks.filter(({ token, tap, artifacts }) =>
    outdated.has(token) && tap && artifacts.length > 0 &&
    !artifacts.some((artifact) => artifact.app || artifact.target?.toLowerCase().endsWith(".app") ||
      artifact.pkg || artifact.installer),
  );
  return available + packages.length;
}

// Check.buildBump distinguishes two builds of the same marketing version.
// Some feeds already append the remote build to the displayed version.
function versionLine(row) {
  const { installedVersion: installed, latestVersion: latest, installedBuild, latestBuild } = row;
  if (row.hasUpdate && installedBuild && latestBuild &&
    (latest === installed || latest === `${installed} (${latestBuild})`)) {
    const from = installedBuild.replace(/^\p{L}+-/u, "");
    const to = latestBuild.replace(/^\p{L}+-/u, "");
    if (from !== to) return { installed: `${installed} (${from})`, latest: `${installed} (${to})` };
  }
  return { installed, latest };
}

export async function syncDemo({ appRepo, siteRoot, selfVersion }) {
  // A display name alone might select an unrelated local application.
  const identities = process.env.DUO_DEMO_IDS;
  if (!identities) fail("Set DUO_DEMO_IDS to the private app identity file before syncing the demo.");
  const ids = JSON.parse(await readFile(identities, "utf8"));
  for (const { name } of DEMO_APPS) {
    if (typeof ids?.[name] !== "string" || !ids[name].trim()) fail(`Missing private identity for ${name}`);
  }
  const strings = await readCatalogStrings(appRepo);
  const rows = duoCheck();
  const apps = [];
  const icons = [];
  for (const { name, runtime, example } of DEMO_APPS) {
    const matches = rows.filter((row) => !row.tool && row.bundleID === ids[name]);
    if (matches.length > 1) fail(`Multiple installations of ${name}`);
    const [row] = matches;
    if (row?.name !== name) fail(`No matching installation of ${name}`);
    if (!row.latestVersion || !row.installedVersion) fail(`duo check found no version for ${name}`);
    const slug = name.toLowerCase();
    const icon = `${slug}.png`;
    icons.push({ path: row.path, icon });
    apps.push({
      bundleID: `example.duo.${slug}`,
      name,
      runtime,
      example,
      source: row.source ?? "Other",
      ...versionLine(row),
      hasUpdate: row.hasUpdate,
      icon: `/demo/icons/${icon}`,
    });
  }
  apps.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

  // Publish aggregate counts only. Project names, package names and local
  // paths from the CLI must stay on the machine doing the sync.
  const groups = new Map();
  for (const row of rows) {
    if (!row.tool || !row.hasUpdate) continue;
    if (row.canUpdate == null) fail("Use DuoUpdater CLI 0.5.42 or later to sync actionable tool updates.");
    if (!row.canUpdate) continue;
    const manager = row.manager ?? row.tool;
    const name = ["npm", "pnpm", "uv"].includes(manager) ? manager : "Other";
    groups.set(name, (groups.get(name) ?? 0) + 1);
  }
  const demo = {
    syncedAt: new Date().toISOString().slice(0, 10),
    selfVersion,
    apps,
    homebrewUpdates: brewUpdates(),
    toolGroups: Array.from(groups, ([name, updates]) => ({ name, updates })),
  };
  // Finish every local lookup and render before touching the deployed snapshot.
  // A merge copy would leave old bundle-named icons publicly accessible.
  const destination = join(siteRoot, "public", "demo", "icons");
  if (existsSync(destination)) {
    const expected = new Set(icons.map(({ icon }) => icon));
    if ((await readdir(destination)).some((name) => /\.png$/i.test(name) && !expected.has(name))) {
      fail("Move obsolete PNGs out of public/demo/icons before syncing the demo.");
    }
  }
  const scratch = await mkdtemp(join(tmpdir(), "duo-demo-"));
  try {
    for (const { path, icon } of icons) renderIcon(path, join(scratch, icon));
    await cp(scratch, destination, { recursive: true });
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
  await writeFile(join(siteRoot, "content", "demo-apps.json"), `${JSON.stringify(demo, null, 2)}\n`);
  const updates = apps.filter((app) => app.hasUpdate).length;
  console.log(`→ content/demo-apps.json (${apps.length} apps, ${updates} with an update)`);

  await writeFile(join(siteRoot, "content", "app-strings.json"), `${JSON.stringify(strings, null, 2)}\n`);
  console.log(`→ content/app-strings.json (${APP_STRINGS.length + 2} strings × ${LANGUAGES.length} languages)`);
}
