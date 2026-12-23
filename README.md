# duo-updater-site

The website for [DuoUpdater](https://github.com/jizhi0v0/duo-updater). Next.js
16, App Router, deployed on Vercel.

```sh
npm ci
npm run dev        # http://localhost:3000
npm run build
```

## Content

The site takes its release notes and screenshots from the DuoUpdater repository.

- `content/changelog.md` and `content/changelog/` contain the source release
  notes and their translations.
- `content/release-dates.json` records the dates in the app's published
  `changelog/published/en.md`. Use the checkout with the published appcast
  after a release. A version without a published date displays none.
- `public/screenshots/*.png` — copied from the app repo's `assets/`.

`npm run sync` refreshes these files from a sibling `../duo-updater` checkout (override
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
bar window in DuoUpdater 0.5.47. The gear opens a settings window based on
0.5.50. Search, sorting, tool groups, update queues, progress and preferences
run in page memory. The download link above the demo still points to the
real release. On phones in both orientations and when scripting is
disabled, the page shows the matching light or dark illustration. Both
come from the same English sample data as the interactive demo.

To refresh them, start a local production build and run
`SITE_URL=http://localhost:3000 npm run capture:menu` with Chrome installed
on macOS. The script captures the sample panel at 420 × 680 and 2× scale
in a new browser context for each appearance. Check the version, counts,
icons, last row and translated descriptions before committing the two PNGs
in `public/demo/`. Rebuild to verify Next.js serves the new images.
The original release screenshot stays in `public/screenshots/` for content sync.

The demo uses sRGB stills from the opening frames of the Golden Gate
Sunset and Night aerials in macOS 27. Light mode uses the sunset with a
separate portrait crop. Dark mode repositions the night image on narrow
screens. These assets live in `public/demo/` and stay out of the glass package.

The checked-in snapshot uses the prototype's curated app versions and
icons from 2026-10-18 and the 0.5.47 menu translations. The displayed
version matches the settings reference.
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

### Main window

Click an app name or choose Changelog from its context menu. The footer
opens the window without a particular destination. App and CLI lists share
the search field with Restore. Remote has its own query. The active tab
keeps its selection by ID as the list changes. Use the arrow keys to move
through the tree and expand or collapse source groups.

The first rescan demonstrates a failed check for IINA. The first Handy
download is interrupted. Retry either example, or cancel an update in the
other surface. Update All runs up to three app jobs at a time. Check
concurrency in Settings has a separate purpose. Enabling backups retains
the previous version when a simulated install completes. The Restore tab
lets you inspect a backup and confirm restoring it.

Notes, package names, versions and host responses are examples. Copying a
note uses the browser clipboard only after a click. If access is denied,
the text is selected for manual copying. The simulated hand-offs, CLI and
package views never run commands or contact a host.

### Desktop session

The sparkle beside the version opens What's New. The sidebar lists the
installed demo version and all older versions. The home page includes the
version list and the installed notes. Selecting an older version loads the
localized history from the site's prerendered `/changelog/notes.json` route
once. Missing translations use English. If an entry cannot load, retry
in the window or follow the link to that version in the changelog.
Copy uses the selected release's Markdown or one list item per paragraph
for legacy notes. If the browser blocks clipboard access, the same text
is selected for manual copying. Escape returns to the Copy button.

The timeline button opens Release Log. The example
inventory records the snapshot date, so the Patterns grid remains empty
until a fixture supplies exact publication times.

The activity icon opens Network. Downloads counts completed transfers
handled by the simulated updater. Requests shows example checks and
transfer outcomes, with filters and a local NDJSON export. Discarding the
request log retains the download ledger and the automatic update events.
The first failed Handy install also appears in Diagnostics. A report starts
from the example and can be edited or copied. The demo never sends it.

With focus in the demo, use F6 and Shift-F6 to move between open windows.
Command-comma opens Settings. Command-F focuses the current search field.
Control also works in place of Command. The browser may reserve a shortcut.
Open windows from the menu or their restore buttons at any time.

Only scheduled background checks start automatic updates. Manual checks,
per-app exclusions, skipped versions and ignored apps retain their own
behavior. Background checks for sample hosts use the same schedule. The
Quit button ends the simulated session after any active installs finish.
Relaunch keeps preferences and installed versions. Reload the page to reset.


### Settings

Open the gear at the top of the popover. The desktop, menu, preferences,
page index, icons, search terms and install policies live in this project.
The separate Playground shows each control with neutral sample data.
The settings window loads on demand. Close and reopen it from the gear,
or restore a minimized window from the button at the lower right.

General has 14 controls. Automatic Updates includes the suggestions board.
Backups lets you choose a destination and clean up sample copies. Right-click
an app in the menu to change its automatic update policy. All 13 pages
are interactive. Search the 44 settings and the examples Lumen and Orbit.
Notifications controls which tools contribute to the badge. Storage shows
the local part of the backup inventory. Manage opens Backups and clears
the search. Try adding a duplicate folder, changing channels, using a
sample account or cancelling an Xcode download while switching pages.

The app icon in `public/demo/updater.png` is the 128 px rendition in the
0.5.50 (182) release's AppIcon.icns. Sign-in, host checks, CLI setup,
permission requests and reports use examples. Credential fields are
read-only. Changing the Dock setting moves the count on or off the menu
bar. Homebrew notifications start enabled in this example. In the fixture,
`homebrewUpdates` is a count (including zero) or `null` for no Homebrew.
The window never queries a visitor's Mac or runs an installer.

Run `npm run sync:settings` to extract the strings listed in
`scripts/settings-keys.json` from the pinned tag in a sibling `duo-updater`
checkout. Set `APP_REPO` to use another checkout containing the same tag.
This command only refreshes `content/settings-strings.json`. The site
supplies its own window labels in `components/demo/settings/windowLabels.json`
and simulation labels in `demoLabels.json` in the same directory.

### Browser regression tests

Run `npm run build` and `npm start` before the browser tests. In another
terminal, run `npx playwright install webkit firefox`, then
`npm run test:demo`. Set `BROWSER=firefox` or `BROWSER=chrome` to repeat
with Firefox or an installed Chrome. `SITE_URL` defaults to
`http://localhost:3000`. Use the English root URL for these tests.

| Command | Coverage |
| --- | --- |
| `npm run test:settings` | Pages, search, menus, sheets and field interaction |
| `npm run test:workbench` | App and package lists, backups, queue, failures and retry |
| `npm run test:desktop` | Window focus, scheduled checks, history, exports, quit and relaunch |
| `npm run test:reference` | Localized home and editor links, packaged components, download and static image |

Use `EXPECT_RELEASE_FALLBACK=1 npm run test:reference` against a build
with the latest release unavailable. It requires the releases page link
on each localized home page. The flag only changes the assertion.

### Compare two production builds

Run both English roots on loopback on the same Mac. Close other test
processes before measuring. Use the same display, Chrome version and
power settings for both runs.

```sh
BASELINE_URL=http://localhost:3001 SITE_URL=http://localhost:3000 npm run compare:demo
```

The command saves paired 2× PNGs and `report.json` in a local temporary
directory. It captures the panel, General, the selected schedule, hover
and Setapp help at 1440 × 960 in both appearances. The clock stays fixed
during capture so “just now” cannot change while the page loads. Each
scene must produce two identical consecutive captures. The script also checks
resting geometry and idle animation work. Add `-- --strict` to fail when any
pixel changes by more than one level in any channel. Run that check
against the same build first to isolate capture noise.

The timing sample uses fresh pages, normal motion and the browser's own
frame clock. It checks the actual scroll position between frames to
verify that the content moved in both directions.
Compare median, p95, p99 and intervals over 25 ms during four seconds of
scrolling. Repeat a slowdown on an idle machine before attributing it to
a code change. For a visual difference inspect both PNGs and the recorded
bounds, then compare the affected gesture with the native reference and
the DuoGlass browser tests. Keep private captures local. Only adopt a new
baseline after explaining the differences.

## DuoGlass

See the [integration plan](docs/duo-glass-plan.md) for milestone results,
release checks and the remaining work before 1.0.

The site installs the `@duoupdater/glass` 0.3.1-rc.1 candidate from a versioned archive in `vendor/`.
`npm ci` verifies it against `package-lock.json`. The library and Playground
sources live in [duo-glass](https://github.com/jizhi0v0/duo-glass). A site
checkout builds on its own. For smaller integrations, see `examples/panel`
and `examples/reading-list` in the matching library source.

The credit below the interactive home page demo opens `/duoglass`. The
static screenshot keeps its original caption without the credit. Localized
pages keep their prefix, so the editor can link back to the same language.
The editor runs in English in a standalone document. Its scripts and styles
load only on that route.

To show the editor's GitHub button, set `DUOGLASS_GITHUB_URL` to the repository URL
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
