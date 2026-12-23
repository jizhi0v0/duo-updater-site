import { Check } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import type { RefractionBounds } from "@duoupdater/glass/refraction";
import { PopoverGlyph } from "./PopoverGlyph";

export type ListOrder = { sort: "name" | "recent"; group: "none" | "source" };

export const orderGroups = [
  { key: "sort", label: "Sort", choices: [["name", "Name"], ["recent", "Recent"]] },
  { key: "group", label: "Group By", choices: [["none", "None"], ["source", "Update Source"]] },
] as const;

export function SortMenu({ value, onChange, onBounds, t }: {
  value: ListOrder;
  onChange: (value: ListOrder) => void;
  onBounds: (bounds: RefractionBounds | null) => void;
  t: (key: string) => string;
}) {
  const [open, setOpen] = useState<"pointer" | "first" | "last" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const button = trigger.current;
    const surface = menu.current;
    const desktop = button?.closest(".pd-desktop");
    const panel = button?.closest(".pd-panel");
    if (!surface || !button || !desktop || !panel) return;
    const position = () => {
      const bounds = desktop.getBoundingClientRect();
      const anchor = button.getBoundingClientRect();
      const width = surface.offsetWidth;
      const height = surface.offsetHeight;
      const left = Math.max(bounds.left + 6, Math.min(anchor.left + 5, bounds.right - width - 6));
      const above = anchor.bottom + height + 12 > bounds.bottom;
      surface.style.left = `${left - anchor.left}px`;
      surface.style.top = `${above ? -height - 4.5 : anchor.height + 4.5}px`;
      surface.style.transformOrigin = `${anchor.left + anchor.width / 2 - left}px ${above ? "bottom" : "top"}`;
      // Above the trigger the menu samples the list itself. Only the
      // downward placement opens onto the exposed wallpaper.
      onBounds(above ? null : {
        x: Math.round(left - bounds.left),
        y: Math.round(anchor.bottom + 4.5 - bounds.top),
        width, height, radius: parseFloat(getComputedStyle(surface).borderTopLeftRadius),
      });
    };
    position();
    const items = Array.from(surface.querySelectorAll("button"));
    const search = panel.querySelector('input[type="search"]');
    if (open === "first" || open === "last") {
      items[open === "first" ? 0 : items.length - 1].focus({ preventScroll: true });
    } else if (document.activeElement !== search) {
      // Keep the native search focus, but never leave an action behind
      // the open menu ready to receive Enter or Space.
      const selected = items.find((item) => item.getAttribute("aria-checked") === "true");
      (selected ?? items[0]).focus({ preventScroll: true });
    }
    const observer = new ResizeObserver(position);
    observer.observe(desktop);
    observer.observe(panel);
    observer.observe(surface);
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !button.contains(event.target) && !surface.contains(event.target)) {
        setOpen(null);
      }
    };
    const navigate = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (event.target === search && (event.key === "Home" || event.key === "End")) return;
      if (event.key === "Tab") {
        setOpen(null);
        return;
      }
      if (!["Escape", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") {
        setOpen(null);
        button.focus({ preventScroll: true });
        return;
      }
      const current = items.findIndex((item) => item === document.activeElement);
      const next = event.key === "Home" ? 0
        : event.key === "End" ? items.length - 1
        : event.key === "ArrowUp" ? Math.max(0, current) - 1 : current + 1;
      items[(next + items.length) % items.length].focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", navigate, true);
    return () => {
      observer.disconnect();
      onBounds(null);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", navigate, true);
    };
  }, [open, onBounds]);

  return (
    <div className="pd-sort">
      <button
        type="button"
        className="pd-icon-button pd-sort-trigger"
        ref={trigger}
        title={t("Sort")}
        aria-label={t("Sort")}
        aria-haspopup="menu"
        aria-expanded={!!open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => setOpen(open ? null : event.detail ? "pointer" : "first")}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            setOpen(event.key === "ArrowUp" ? "last" : "first");
          }
        }}
      >
        <PopoverGlyph name="sort" size={14} />
      </button>
      {open && (
        <div className="pd-sort-menu dg-menu" ref={menu} role="menu" aria-label={t("Sort")}>
          {orderGroups.map(({ key, label, choices }) => (
            <div key={key} role="group" aria-label={t(label)}>
              <div className="pd-sort-label">{t(label)}</div>
              {choices.map(([choice, title]) => (
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={value[key] === choice}
                  tabIndex={-1}
                  key={choice}
                  onClick={(event) => {
                    onChange({ ...value, [key]: choice });
                    setOpen(null);
                    // Mouse selection can also remove the focused menu item.
                    // Keep search focus when the panel preserved it on mousedown.
                    if (!event.detail || !document.activeElement?.matches('input[type="search"]')) {
                      trigger.current?.focus({ preventScroll: true });
                    }
                  }}
                >
                  {value[key] === choice && <Check size={12} strokeWidth={3.5} aria-hidden="true" />}
                  {t(title)}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
