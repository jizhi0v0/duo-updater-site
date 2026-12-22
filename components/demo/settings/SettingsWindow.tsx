import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Settings } from "lucide-react";
import {
  applicationLayout, WindowSurface, type Bounds, type Size, type SurfaceState, type Tile, type WindowDrag,
} from "@duoupdater/glass/desktop";
import "@duoupdater/glass/window.css";
import "@duoupdater/glass/desktop.css";
import type { Translate } from "@/lib/demo";
import type { LocaleID } from "@/i18n/locales";
import windowLabels from "./windowLabels.json";
import { Updater } from "./Updater";
import type { Preferences } from "./preferences";
import "./settings.css";

const size = { width: 680, height: 492, minWidth: 660, minHeight: 492, sidebarWidth: 212 };

type Visibility = "open" | "closed" | "minimized";
export default function SettingsWindow({ state, active, activate, dismiss, toggleRef, ...content }: {
  state: Visibility;
  active: boolean;
  activate: () => void;
  dismiss: (next: Visibility) => void;
  toggleRef: RefObject<HTMLButtonElement | null>;
  t: Translate;
  locale: string;
  prefs: Preferences;
  change: (patch: Partial<Preferences>) => void;
  brewInstalled: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const blockedPress = useRef(false);
  const labels = windowLabels[content.locale.toLowerCase() as LocaleID];
  const [canvas, setCanvas] = useState<Size>();
  const [placement, place] = useState<Bounds | null>(null);
  const [tile, arrange] = useState<Tile | "fill">();
  const [drag, setDrag] = useState<WindowDrag | null>(null);
  const [sidebar, setSidebar] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const title = content.t("Settings");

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
  const layout = canvas && applicationLayout(canvas, draft ?? placement, size, draft ? undefined : tile);
  const compact = !!layout && layout.bounds.width < 560;
  const visible = compact ? overlay : sidebar;
  const ready = !!layout && state === "open";
  const background = ready && !active;
  useLayoutEffect(() => {
    if (!ready || !active) return;
    const node = stage.current!;
    const target = node.querySelector<HTMLElement>(".dg-sidebar:not([inert]) input, .dg-sidebar-toggle");
    target?.focus({ preventScroll: true });
  }, [ready]);

  const slot = { x: (canvas?.width ?? 0) - 58, y: (canvas?.height ?? 0) - 50, width: 46, height: 38 };
  const item: SurfaceState | undefined = layout && {
    title, layout, slot, placement, compact, sidebar: visible, fullscreen: false, front: true,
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
      }
    },
  };

  return (
    <div ref={stage} className="pd-workspace" data-dg-desktop="" data-state={state}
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
      onFocus={() => { if (background) activate(); }}>
      {item && <WindowSurface item={item} active={active && ready} setDrag={setDrag}
        className="pd-settings" label={title} labels={labels} behavior="tile"
        focusAfterDismiss={node => node.querySelector<HTMLButtonElement>(".pd-restore") ?? toggleRef.current}>
        <Updater {...content} labels={labels} open={ready} sidebar={visible} compact={compact}
          showSidebar={compact ? setOverlay : setSidebar} />
      </WindowSurface>}
      {state === "minimized" && (
        <button type="button" className="pd-restore" aria-label={title} title={title}
          style={{ left: slot.x, top: slot.y, width: slot.width, height: slot.height }}
          onClick={activate}><Settings size={21} /></button>
      )}
    </div>
  );
}
