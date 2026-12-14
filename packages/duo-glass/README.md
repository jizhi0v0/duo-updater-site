# DuoGlass

A private set of materials for HTML popovers. The first reference is the
DuoUpdater 0.5.47 menu bar window on macOS 27.2 at 2×. The browser samples
whatever is behind the window, including text under a second popover.

The package ships CSS, TypeScript and TSX source. Use a bundler that compiles
these files. This site lists `@duoupdater/glass` in Next's
`transpilePackages`. The optional React components use React 18 or newer.
The wallpaper effect also requires Canvas 2D and `ResizeObserver`.

## Window

Import the stylesheet once. Position the element and give the content a
stacking level above the glass. Keep the window's overflow visible so the
filter can sample outside its edges. Clip scrolling content separately.

```tsx
import "@duoupdater/glass/material.css";
import { GlassHighlights } from "@duoupdater/glass/react";

export function Window({ children }: { children: React.ReactNode }) {
  return (
    <section className="dg-window" style={{ position: "relative" }}>
      <GlassHighlights />
      <div style={{ position: "relative", zIndex: 1 }}>{children}</div>
    </section>
  );
}
```

The component mixes an 18px blur into the backdrop before applying a 6px
blur and the color adjustments. Override `--dg-diffusion` (a fraction from
0 to 1) and `--dg-blur` (a length) on the window to tune the mix. For a
CSS-only window, omit the component and its import. That uses a single
blur of 9.5px in light mode and 9px in dark mode.

Override `--dg-radius`, `--dg-tint`, `--dg-edge` and `--dg-light` on the
surface. Setting `--dg-filter` replaces the complete foreground filter
including its blur. `--dg-bleed` controls how far past each edge to
sample. The default is 28 CSS pixels on each side.

## Refraction over a known wallpaper

For an opaque CSS wallpaper, put `WallpaperRefraction` first inside the
desktop, before the menu bar and the glass window. It inherits the background
of its parent. The window must be a positioned sibling with the same offset
parent and a uniform radius in pixels. Keep the same target mounted while
the effect is active. Its position should follow the size of the desktop
or window. Remove the effect when hiding the window.

For a nested menu whose position is already calculated, pass a measured
`{ x, y, width, height, radius }` as `target` instead of a ref. Use whole CSS
pixels relative to the wallpaper and update the bounds when the menu moves.
The refraction layer stays behind the windows so the menu still samples the
actual text and controls underneath it.

```tsx
"use client";

import { useRef } from "react";
import { WallpaperRefraction } from "@duoupdater/glass/refraction";
import { GlassHighlights } from "@duoupdater/glass/react";
import "@duoupdater/glass/material.css";

export function Desktop() {
  const panel = useRef<HTMLElement>(null);
  return (
    <div style={{ position: "relative", height: 400, background: "linear-gradient(65deg, #08c, #f96)" }}>
      <WallpaperRefraction target={panel} />
      <section className="dg-window" ref={panel} style={{ position: "absolute", inset: 40 }}>
        <GlassHighlights />
        <div style={{ position: "relative" }}>Updates</div>
      </section>
    </div>
  );
}
```

The default `offset` of 56 CSS pixels is the maximum inward sampling
distance. It falls off quadratically to zero across the outer `band` of
10 CSS pixels. The field scales during resize and is recalculated after
64 ms of stable geometry. The two most recent sizes stay cached while
mounted. The canvas only generates a displacement field for an SVG filter.
The field contains no screen or page pixels. The example requires data
images and a background aligned to the full desktop. For a scrolling page
or live content underneath, use the basic window without this extra layer.

## Anchored callout

Use the following structure inside a positioned host. Set explicit geometry
on the callout with border-box sizing. Keep padding on the content.

```html
<aside class="dg-callout" style="position:absolute; width:300px; box-sizing:border-box">
  <svg class="dg-callout-edge" aria-hidden="true"><path /></svg>
  <div style="position:relative; padding:14px">Details</div>
</aside>
```

```ts
import { shapeCallout } from "@duoupdater/glass/callout";

const box = document.querySelector<HTMLElement>(".dg-callout")!;
const outline = box.querySelector<SVGPathElement>(".dg-callout-edge path")!;
shapeCallout(box, outline, 150, false);
```

Call after layout and again when the anchor or surface moves or resizes.
The third argument is the trigger's horizontal center measured from the
callout's left edge, in untransformed CSS pixels. Pass `true` when the
callout is above the trigger. Reserve 11px for the pointer. Use a uniform
radius and supply the bleed in pixels. The SVG mask and the outline share
one path. The host must allow data-URL images. The caller manages dismissal,
focus, positioning and any observers.

## Rendering limits

- The default material follows the system's light and dark appearances. The
  highlight layer uses an inline SVG color transform or a WebKit blend.
  Only the optional refraction layer creates a canvas. All layers run
  without a continuous animation loop, screen capture or remote dependencies.
- A browser without backdrop filters gets a solid canvas color. Browsers
  that report reduced transparency use the same opaque treatment. Motion
  is controlled by the host.
- The presets approximate a specific macOS popover. They do not implement
  an optical model of arbitrary glass shapes. Color management, nested
  backdrops, high-contrast edges, fonts and GPU compositing vary by browser.
  Compare both appearances on the target background at actual size.
