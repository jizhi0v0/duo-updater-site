# DuoGlass integration plan

Updated 2026-12-23 · [Home page](https://duoupdater.app/) ·
[Playground](https://duoupdater.app/duoglass#components) ·
[Library roadmap](https://github.com/jizhi0v0/duo-glass/blob/main/ROADMAP.md)

## Current scope

The home page is the first consumer of DuoGlass. The site owns the sample
data, translations, app icons and simulated updates. The library owns the
glass surfaces, navigation, form controls and window behavior. The real Mac
download stays available independently of the demo.

P0–P10 established the materials, desktop, settings, menu bar and application
windows. The [original proposal](https://github.com/jizhi0v0/duo-updater-site/blob/e794243246b74366da30dce65785f41440c532dc/docs/duo-glass-plan.md)
preserves the initial renderer experiments and proposed thresholds. Use
the [demo documentation](../README.md#interactive-menu-bar-demo) for the
implemented behavior and reference versions.

This checkout pairs the **0.3.1-rc.1** archive in `vendor/` with the
standalone Playground in `public/duoglass/`. The published npm baseline
is **0.3.0**. Deploying this site and releasing the package are separate
operations.

## P11–P15 · Implemented and checked locally

| Stage | Site behavior | How to check it |
| --- | --- | --- |
| P11 · Native fidelity | General uses the revised schedule menu and anchored Setapp help. | Compare with [DuoUpdater 0.5.50 (182)](https://github.com/jizhi0v0/duo-glass/blob/main/docs/fidelity.md) at 680 × 492. Reselect the current schedule, reopen during dismissal and interrupt help without changing the checkbox. |
| P12 · Small screens | Phones and browsers with scripting disabled show a light or dark image of the same 14-update sample. Descriptions cover all 11 locales. | Check a cold visit in both orientations, the German download action and the release-page fallback. Refresh the pair with `npm run capture:menu` against a local production build. |
| P13 · Component discovery | The localized credit opens a standalone editor. Both searches accept export names and all 21 examples include imports. | Search for `useWindowStack`, check the desktop import, try the example and return to the same language. Verify focus and selection when clipboard permission is delayed. |
| P14 · Repeatable comparisons | [Compare two production builds](../README.md#compare-two-production-builds) records five scenes in two appearances and measures frame intervals on fresh pages. | Run the same build against itself with `--strict` first. Verify the scroll position changes in both directions and inspect any idle work. |
| P15 · Package compatibility | The lockfile pins the candidate. The site builds without a sibling checkout. | Rebuild the [Playground snapshot](../README.md#duoglass) from the same library source and compare assets and notices. Check CSS alone, React 18 and 19, fresh installs and upgrades from 0.2.0 and 0.3.0. |

The local production build passed 139 site checks in each of Chrome,
Playwright WebKit and Firefox. A separate build with the latest release
unavailable passed 13 reference checks per engine. The same-build comparison
matched all ten scenes. Against 0.3.0 the visible changes were confined to
the schedule menu and its edge. Browser blur, shadow and glyph rendering
still differ slightly from macOS.

## Deployment checks

1. Build from a clean checkout with `npm ci` and `npm run build`. Verify
   the archive, lockfile, editor assets and image pair together. Keep
   native recordings, individual device information and test logs private.
2. Check the preview before updating the production branch. Open a localized
   home page, try Settings and follow the credit to Components. Confirm that
   the editor loads on its own route and returns to the same locale.
3. Verify the production domain serves the intended commit. Repeat the
   download, editor and small-screen checks on the public URL. Record the
   result against the deployment. If a rollback is needed, restore the
   previous site build with its matching package, lockfile and editor.

## Remaining work before 1.0

- [ ] Repeat rotation, zoom and touch dismissal on physical iPhone and iPad
  hardware. Current coverage includes simulators and browser emulation.
- [ ] Check spoken names, state changes, focus return and copy recovery
  with VoiceOver. Current checks cover the accessibility tree and keyboard.
- [ ] Agree on public CSS variables, classes and compound component members
  with the library. Document any migration and verify the next published
  package in clean consumers before changing the site pin.
