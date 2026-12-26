# DuoGlass integration plan

Updated 2026-12-26 · [Home page](https://duoupdater.app/) ·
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

This checkout pairs the [0.3.1 package](https://www.npmjs.com/package/@duoupdater/glass/v/0.3.1)
in `vendor/` with the standalone Playground in `public/duoglass/`.
The site builds without access to a sibling checkout.

## P16–P20 · DuoGlass 0.3.1

| Stage | Integration checks |
| --- | --- |
| P16 · Touch and zoom | Open Components, scroll, search for `InfoButton` and tap Help. Pan at 2× zoom. Check the bubble and pointer, the picker position, nested menus, sheets and Export. Shrink the visible area while searching and keep the selected result reachable. |
| P17 · Accessibility | With VoiceOver, check the search instructions, Help description and focus return. Deny clipboard access and check the selected text and manual copy message. |
| P18 · Public API | Use the library’s [supported CSS hooks and window parts](https://github.com/jizhi0v0/duo-glass/blob/main/docs/consumer.md#supported-styling-and-window-parts). The demo needs no extra zoom offsets. |
| P19 · Compatibility | Test clean installs and upgrades with CSS alone, React 18 and React 19. Check the light and dark demo at the same viewport, including a long translation and the download fallback. |
| P20 · Release | Verify the [release archive](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.3.1) against the npm download, site archive and lockfile. Rebuild the Playground from the tagged source and compare all three assets and the license notices. |

## P11–P15 · Implemented and checked locally

| Stage | Site behavior | How to check it |
| --- | --- | --- |
| P11 · Native fidelity | General uses the revised schedule menu and anchored Setapp help. | Compare with [DuoUpdater 0.5.50 (182)](https://github.com/jizhi0v0/duo-glass/blob/main/docs/fidelity.md) at 680 × 492. Reselect the current schedule, reopen during dismissal and interrupt help without changing the checkbox. |
| P12 · Small screens | Phones and browsers with scripting disabled show a light or dark image of the same 14-update sample. Descriptions cover all 11 locales. | Check a cold visit in both orientations, the German download action and the release-page fallback. Refresh the pair with `npm run capture:menu` against a local production build. |
| P13 · Component discovery | The localized credit opens a standalone editor. Both searches accept export names and all 21 examples include imports. | Search for `useWindowStack`, check the desktop import, try the example and return to the same language. Verify focus and selection when clipboard permission is delayed. |
| P14 · Repeatable comparisons | [Compare two production builds](../README.md#compare-two-production-builds) records five scenes in two appearances and measures frame intervals on fresh pages. | Run the same build against itself with `--strict` first. Verify the scroll position changes in both directions and inspect any idle work. |
| P15 · Package compatibility | The lockfile pins the candidate. The site builds without a sibling checkout. | Rebuild the [Playground snapshot](../README.md#duoglass) from the same library source and compare assets and notices. Check CSS alone, React 18 and 19, fresh installs and upgrades from 0.2.0 and 0.3.0. |

The 0.3.1-rc.1 production build passed 139 site checks in each of Chrome,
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

The [library device checks](https://github.com/jizhi0v0/duo-glass/blob/main/ROADMAP.md#device-checks-before-10)
track physical iPhone coverage and the macOS VoiceOver caption checks.
Repeat rotation, pinch, scrolling, touch dismissal and VoiceOver recovery
on the released build on physical iPhone and iPad hardware.
