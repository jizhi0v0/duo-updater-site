// Read only the pinned release's public catalog. This snapshot can be
// refreshed independently of the menu demo, without scanning the host Mac.
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { catalogStrings, LANGUAGES } from "./sync-demo.mjs";

const tag = "v0.5.50";
const repo = process.env.APP_REPO ?? "../duo-updater";
const catalog = JSON.parse(execFileSync("git", ["-C", repo, "show", tag + ":App/Resources/Localizable.xcstrings"], {
  encoding: "utf8", maxBuffer: 16 * 1024 * 1024,
}));
const keys = JSON.parse(await readFile("scripts/settings-keys.json", "utf8"));
const strings = Object.fromEntries(LANGUAGES.map(({ site, app }) => [site, catalogStrings(catalog, app, keys)]));
await writeFile("content/settings-strings.json", JSON.stringify(strings, null, 2) + "\n");
