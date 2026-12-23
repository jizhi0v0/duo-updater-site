import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  applicationLayout, WindowSurface, type Bounds, type Size, type SurfaceState, type Tile, type WindowDrag, type WindowSize,
  type WindowVisibility,
} from "@duoupdater/glass/desktop";
import "@duoupdater/glass/window.css";
import "@duoupdater/glass/desktop.css";
import type { LocaleID } from "@/i18n/locales";
import type { WindowID } from "./desktop-types";
import windowLabels from "./settings/windowLabels.json";
import "./window.css";

export type WindowProps = {
  id: WindowID;
  depth: number;
  state: WindowVisibility;
  active: boolean;
  front: boolean;
  activate: () => void;
  dismiss: (next: Exclude<WindowVisibility, "open">) => void;
  remember: (target: HTMLElement) => void;
  initialFocus: (node: HTMLElement) => HTMLElement | null;
  focusAfterDismiss: (node: HTMLElement) => HTMLElement | null;
};

export type WindowContent = {
  open: boolean;
  compact: boolean;
  sidebar: boolean;
  showSidebar: (show: boolean) => void;
  labels: typeof windowLabels.en;
};

export function DemoWindow({ id, depth, state, active, front, activate, dismiss, initialFocus, remember, focusAfterDismiss, locale, title, size,
  slotIndex, icon, className, split, children }: WindowProps & {
  locale: string;
  title: string;
  size: WindowSize;
  slotIndex: number;
  icon: ReactNode;
  className: string;
  split?: { min: number; max: number };
  children: (content: WindowContent) => ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const blockedPress = useRef(false);
  const labels = windowLabels[locale.toLowerCase() as LocaleID];
  const [canvas, setCanvas] = useState<Size>();
  const [placement, place] = useState<Bounds | null>(null);
  const [tile, arrange] = useState<Tile | "fill">();
  const [drag, setDrag] = useState<WindowDrag | null>(null);
  const [sidebar, setSidebar] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const [width, setWidth] = useState(size.sidebarWidth);
  const adjustment = drag?.draft;
  const divider = adjustment && "sidebarWidth" in adjustment ? adjustment.sidebarWidth : width;
  const controls = {
    ...labels,
    close: labels.close.replace("{title}", title),
    zoom: labels.zoom.replace("{title}", title),
    minimize: labels.minimize.replace("{title}", title),
    restore: labels.restore.replace("{title}", title),
  };

  useLayoutEffect(() => {
    const node = stage.current!;
    function measure() {
      if (node.clientWidth && node.clientHeight) {
        setCanvas({ width: node.clientWidth, height: node.clientHeight });
      }
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, []);

  const draft = drag?.draft && "bounds" in drag.draft ? drag.draft.bounds : null;
  const layout = canvas && applicationLayout(canvas, draft ?? placement,
    { ...size, sidebarWidth: divider || width }, draft ? undefined : tile);
  if (layout && split) {
    layout.minSidebar = split.min;
    layout.maxSidebar = split.max;
    layout.defaultSidebar = size.sidebarWidth;
  }
  const compact = !!size.sidebarWidth && !!layout && layout.bounds.width < (split ? 620 : 560);
  const visible = compact ? overlay : sidebar && !!divider;
  const ready = !!layout && state === "open";
  const background = ready && !active;
  useLayoutEffect(() => {
    if (!ready || !active) return;
    initialFocus(stage.current!)?.focus({ preventScroll: true });
  }, [ready]);

  const slot = { x: (canvas?.width ?? 0) - 58 - 54 * slotIndex, y: (canvas?.height ?? 0) - 50, width: 46, height: 38 };
  const item: SurfaceState | undefined = layout && {
    title, layout, slot, placement, compact, sidebar: visible, fullscreen: false, front,
    zoomed: tile === "fill", tile: tile === "fill" ? undefined : tile,
    hidden: state === "open" ? undefined : state, grab: drag?.grab ?? null,
    act(action) {
      if (action === "focus") return activate();
      if (drag) return;
      if (action === "close" || action === "minimize") {
        dismiss(action === "close" ? "closed" : "minimized");
      } else if (action === "zoom") {
        arrange(tile === "fill" ? undefined : "fill");
      } else if (action !== "fullscreen" && action !== "exit") {
        arrange(action);
      }
    },
    commit(next) {
      if ("bounds" in next) {
        place(next.bounds);
        arrange(undefined);
      } else {
        if (next.sidebarWidth) setWidth(next.sidebarWidth);
        setSidebar(!!next.sidebarWidth);
      }
    },
  };

  return (
    <div ref={stage} className="pd-workspace" data-dg-desktop="" data-state={state} data-front={front}
      data-window={id} data-active={active} style={{ zIndex: state === "open" ? -1 - depth : 0 }}
      onPointerDownCapture={event => {
        // Control can be released before click. A blocked pointerdown
        // never reaches the control, so remember it here until click.
        blockedPress.current = !!drag || (background && (!event.isPrimary || event.button !== 0 || event.ctrlKey));
        if (blockedPress.current) {
          event.preventDefault();
          event.stopPropagation();
        } else if (background) activate();
      }}
      onContextMenuCapture={event => { if (background) event.stopPropagation(); }}
      onClickCapture={event => {
        if (event.detail && (blockedPress.current || (background && event.ctrlKey))) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onFocus={event => {
        if (event.target instanceof HTMLElement) remember(event.target);
        if (background) activate();
      }}>
      {item && <WindowSurface item={item} active={active && ready} setDrag={setDrag}
        className={className} label={title} labels={controls} behavior="tile"
        focusAfterDismiss={focusAfterDismiss}>
        {children({ labels: controls, open: ready, sidebar: visible, compact, showSidebar: compact ? setOverlay : setSidebar })}
      </WindowSurface>}
      {state === "minimized" && (
        <button type="button" className="pd-restore" aria-label={title} title={title}
          style={{ left: slot.x, top: slot.y, width: slot.width, height: slot.height }}
          onClick={activate}>{icon}</button>
      )}
    </div>
  );
}
