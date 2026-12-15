# duo-updater-site

The website for [DuoUpdater](https://github.com/jizhi0v0/duo-updater). Next.js
16, App Router, deployed on Vercel.

```sh
npm install
npm run dev        # http://localhost:3000
npm run build
```

## Content

Two kinds of app content are copied from the DuoUpdater repository.

- `content/changelog.md` — copied from the app repo's `CHANGELOG.md`, which is
  the single source of truth for release notes.
- `public/screenshots/*.png` — copied from the app repo's `assets/`.

`npm run sync` refreshes both from a sibling `../duo-updater` checkout (override
with `APP_REPO=/path/to/duo-updater`). **Run it after every app release, then
commit what changed.** The copies are deliberate: a deploy should never fail, or
silently ship different prose, because GitHub's raw CDN was lagging.

`content/docs/*.md` are written for this site and have no upstream — each one
opens with an HTML comment carrying its title, summary and sort order. The
English files decide which docs exist; `content/docs/<locale>/<slug>.md` is a
translation, and a missing one falls back to the English text. **When you
change an English doc, update its translations too** — nothing checks that they
still say the same thing.

The download button reads the latest release from the GitHub API at build time
and revalidates hourly; if that call fails it falls back to the releases page, so
the button always works.

## Interactive menu bar demo

The first figure on the home page uses the [DuoGlass package](#duoglass)
and the HTML controls in `components/demo`. Its starting point is the menu
bar window in DuoUpdater 0.5.47. Search, sorting, tool groups, update queues
and progress run in page memory. Reloading resets the demo. System windows,
settings and Quit are visual references. The download link above the demo
still points to the real release. The original menu bar screenshot appears
on phones in portrait and landscape and whenever JavaScript is disabled.

The demo uses sRGB stills from the opening frames of the Golden Gate
Sunset and Night aerials in macOS 27. Light mode uses the sunset with a
separate portrait crop. Dark mode repositions the night image on narrow
screens. These assets live in `public/demo/` and stay out of the glass package.

The checked-in snapshot uses the prototype's curated app versions and
icons from 2026-10-18, with the 0.5.47 window version and translations.
The ten other tool updates are split into illustrative uv, npm and pnpm
groups. Recent sorts by vendor date when supplied and uses name order for
undated entries. This snapshot has no vendor dates. The demo uses
synthetic bundle identifiers for search, for example `example.duo.bruno`.

A normal `npm run sync` leaves the demo data alone. To refresh it alongside
release content, first check the release tag and source checkout used for
the sync. Run `npm run sync -- --demo` on a Mac with the curated apps in
`scripts/sync-demo.mjs`, the DuoUpdater CLI (0.5.42 or newer), Homebrew
and the app catalog. Set `DUO_DEMO_IDS` to the path of a private JSON
file outside the repository. Map each curated name to its expected local
bundle identifier, for example `{"Bruno":"example.vendor.bruno"}`.
Review `content/demo-apps.json`, `content/app-strings.json` and
`public/demo/icons/` before committing. The sync checks the name and requires
one installation per configured identifier. Only the
curated apps and aggregate tool counts belong in the site. The refresh counts actionable tools,
Homebrew formulae and identifiable app-less casks. It skips opaque package
installers that require the native receipt scan to classify.
Keep diagnostic captures, private test
fixtures and local paths out of these files.

For visual checks, use the same app data, wallpaper, viewport, scaling and
appearance on both sides. Compare the popup, search focus, scrolled list,
overlapping cards and tool groups separately. Test narrow layouts, long
names, cancellation, keyboard navigation, the real download action and
the fallback URL when release lookup fails.

## DuoGlass

The site installs `@duoupdater/glass` from a versioned archive in `vendor/`.
`npm ci` verifies it against `package-lock.json`. The library and Playground
sources live in the separate `duo-glass` repository. A site checkout builds
on its own.

The credit below the interactive home page demo opens `/duoglass`. The
static screenshot keeps its original caption without the credit. Localized
pages keep their prefix, so the editor can link back to the same language.
The editor runs in English in a standalone document. Its scripts and styles
load only on that route.

Leave `DUOGLASS_GITHUB_URL` unset until the DuoGlass repository is public.
To show the editor's GitHub button, set it to the full repository URL
(`https://github.com/<owner>/<repo>`) in the site's build environment and
rebuild. The link opens in a new tab to preserve unsaved edits.

To refresh only the editor, run `npm ci` in the `duo-glass` checkout and
then `npm run sync:playground` in the site. Set `DUOGLASS_REPO` if the
checkout is elsewhere. This rebuilds the editor and copies its browser
assets and third-party notices into `public/duoglass/`. Review and commit
that snapshot with the site. The separate `npm run sync` command still
handles only app content.

To upgrade with the two repositories side by side, use the following steps.

1. In `duo-glass`, run `npm version X.Y.Z --no-git-tag-version` with the
   new version to update both the manifest and lockfile.
2. Run `npm ci` and
   `npm pack --pack-destination ../duo-updater-site/vendor`.
3. In the site, run `npm install ./vendor/duoupdater-glass-X.Y.Z.tgz` with
   the new filename, then `npm run sync:playground`. Verify the demo, editor
   and production build. Remove the old archive and commit the new archive,
   snapshot, `package.json` and `package-lock.json` together.
