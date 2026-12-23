# DuoGlass and the interactive Duo Updater homepage

Proposed plan · 2026-12-14 · First consumer: duo-updater-site

## Target

Match the released macOS menu bar window on a Mac running Safari at 100% zoom. Preserve readable, clickable HTML everywhere. Judge fidelity against the app, including the cases where a surface shows little or no refraction.

The site at `14722ae` has content through 0.5.47, but its menu screenshot shows 0.5.1. The interactive prototype at `feat/interactive-popover` (`5bf7b62`) branched from 0.5.10. Start integration from current main. Use the prototype as a source of interaction logic and fixtures. Compare each port with the selected release.

## 1. Freeze the reference

- Pin the app tag (initial candidate v0.5.47), signed Release build, macOS build, browser versions, display scale, color profile, appearance, accent, transparency settings, locale, wallpaper crop and sample data. Confirm the tag again before capture. Keep the reference fixed throughout each comparison.
- Inspect DuoUpdaterApp.swift and MenuContentView.swift at that tag. Start with the native 370 pt width and measured list height capped at 380 pt. Measure baselines, insets, continuous corners, shadow spread and the bubble arrow from the captures.
- Capture the composited desktop after animation settles. Take two identical frames to measure capture noise. Save motion separately. Include light and dark, closed/open, hover, pressed, search, Show all, tools, progress and a detail bubble over text and icons. Use synthetic names and a redistributable wallpaper for published examples.
- Keep private captures outside the public package. Store a manifest of dimensions, settings, fixture IDs and crop coordinates. A replayable native/web pair is the first deliverable.

## 2. Prove the material in a playground

Build one window and one overlapping bubble first. Compare variants at identical coordinates. Provide a split view, opacity overlay, pixel difference view, fixed zoom, material controls and JSON export. Freeze animation and pointer state when comparing.

| Variant | Experiment | Decision |
| --- | --- | --- |
| CSS | Native backdrop blur, saturation, tint, layered highlights and shadow | Establish the baseline for each surface and the permanent fallback |
| SVG | Apply a displacement map to an aligned copy of the known wallpaper, clipped behind the HTML | Check Safari alignment, seams and edge displacement after scrolling and resize |
| WebGL2 | Sample the same image with a rounded contour and adjustable refraction profile | Prototype only if SVG misses a measured feature or exceeds the performance budget |

Use a diagnostic grid to measure displacement and a second wallpaper to catch overfitting. Tune blur and tint before adding lens effects. Keep the foreground sharp. For the detail bubble, start with live CSS backdrop blur over the actual rows. A wallpaper texture cannot reproduce those rows. Test a row moving underneath. Record any remaining optical mismatch explicitly. Avoid page screenshots, duplicated interactive trees and continuous rendering of a static scene.

### Selection criteria

These are proposed thresholds to calibrate against repeat captures, not benchmark results.

1. Align using layout anchors. Compare the rim, center and bubble separately in a common color space. Mask text, icons and shadows for material comparisons only. Inspect them separately in the full overlay. Target at most 1 CSS px drift for critical edges and baselines.
2. Require a measurable native bend on the diagnostic pattern. On real Safari, aim for at least 15% lower mean rim color difference (ΔE00) versus CSS on both diagnostic and held-out wallpaper, above capture noise. Check edge displacement independently. Reject visible center, shadow or bubble regressions. Revisit the threshold with evidence if capture noise dominates.
3. Record frame times during a repeatable 10-second scroll and resize test on the same Mac. Target p95 within a 60 Hz frame budget during scrolling, no ongoing animation loop at rest and no stale frames after moving or resizing. Compare with CSS on the same device.
4. Publish a comparison sheet internally with captures, measurements, failure cases and the selected renderer per surface. Maintain at most one enhanced renderer in v1. A CSS-only site result is acceptable if it best matches the app. Keep the controlled refraction example available in the playground.

## 3. Extract the reusable library

Use an independent local repository, working name DuoGlass. Start with a framework-free experiment. Extract the following boundaries once the comparison works.

- Core: zero runtime dependencies, material parameters, explicit source bounds and scale, render/update/dispose lifecycle, CSS fallback on missing input or renderer failure. Recompute only when inputs change. Support reduced transparency and motion.
- React: optional peer dependency, GlassSurface with ordinary children, SSR-safe initial CSS, cleanup on remount. Keep rendering layers out of focus order and pointer handling. Test hydration and repeated mount/unmount.
- Playground: shared fixtures, native comparison tools and versioned presets. Keep diagnostics out of production. Start with window and bubble materials. Defer general controls, arbitrary DOM capture, WebGPU and animation dependencies.
- Distribution: test a packed local build in the site before publishing. Document supported backgrounds, visual limitations, fallback behavior, browser matrix and update procedure. Propose MIT after auditing dependencies and reused code. Record source commits, licenses and notices. Confirm package naming and publication separately.

Study [Shu Ding’s liquid-glass](https://github.com/shuding/liquid-glass) and [svg-shaders](https://github.com/shuding/svg-shaders) for displacement, [gentpan/liquidglass](https://github.com/gentpan/liquidglass) for source alignment and [liquidGL](https://github.com/naughtyduk/liquidGL) for GPU rendering. Verify each idea in the playground before adopting it.

## 4. Integrate and release

- In HomePage.tsx, progressively enhance the first figure. Preserve the caption, localized download action and static image when scripting fails. Reserve dimensions before hydration. Keep demo assets and shaders off the critical download path.
- Keep app state, translations and icon assets in the site. Audit the old prototype against the release for search across all apps, Show all, tools navigation, detail dismissal, progress, completion and reset. Use deterministic local simulation without installation, network updates or system changes. Keep the bubble as a sibling of the panel and test clipping and focus return.
- Verify real Safari first, then Chrome, Firefox and narrow iOS Safari. Test both appearances, DPR 1/2 where available, keyboard navigation, reduced motion, lost rendering context, long German strings, Chinese and all 11 locale routes. Compare desktop at native scale. On narrow screens preserve usable controls and document intentional layout differences.
- Run the site production build, compare against the original page for loading and layout shifts, click the real download action and check localized links and unavailable release data. Run independent code review before shipping. Attach per-browser captures, unresolved differences and untested states to the review.
- Roll out via a preview first. Keep the static figure as the rollback path and allow disabling enhanced rendering independently. Recheck the reference manifest when release UI changes.
