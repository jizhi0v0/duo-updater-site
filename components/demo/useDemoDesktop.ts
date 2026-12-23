import { useLayoutEffect, useRef, type RefObject } from "react";
import { useWindowStack } from "@duoupdater/glass/desktop";
import type { WindowProps } from "./DemoWindow";
import type { WindowID } from "./desktop-types";

export function useDemoDesktop(root: RefObject<HTMLDivElement | null>, collapse: () => void) {
  const stack = useWindowStack<WindowID>();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const previous = useRef(new Map<WindowID, HTMLElement>());
  const moveFocus = useRef(false);

  function nextFocus(id: WindowID, node: HTMLElement) {
    const saved = previous.current.get(id);
    if (saved && node.contains(saved) && saved.getClientRects().length &&
      !saved.matches(":disabled") && !saved.closest("[inert]")) return saved;
    return node.querySelector<HTMLElement>('.dg-sidebar:not([inert]) .dg-source-row[aria-selected="true"]')
      ?? node.querySelector<HTMLElement>(".dg-sidebar:not([inert]) input, .dg-sidebar-toggle")
      ?? node.querySelector<HTMLElement>(".dg-surface");
  }

  function exposed() {
    const node = root.current?.querySelector<HTMLElement>('.pd-workspace[data-active="true"][data-state="open"]');
    return node && nextFocus(node.dataset.window as WindowID, node);
  }

  // A pointer activation lets the hit control take focus. Menu links and
  // keyboard rotation need an explicit destination, including on Safari.
  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    exposed()?.focus({ preventScroll: true });
  });

  function windowProps(id: WindowID): WindowProps {
    return {
      id, depth: stack.order.indexOf(id), state: stack.states.get(id) ?? "closed",
      front: stack.front === id, active: stack.active === id,
      activate() {
        collapse();
        stack.show(id);
      },
      dismiss(next) {
        stack.dismiss(id, next);
      },
      remember(target) {
        if (!target.closest(".dg-lights, .pd-restore, dialog, .dg-form-popup") &&
          !target.matches(".dg-surface")) previous.current.set(id, target);
      },
      initialFocus: node => nextFocus(id, node),
      focusAfterDismiss: node => exposed() ?? node.querySelector<HTMLButtonElement>(".pd-restore") ?? toggleRef.current,
    };
  }

  function reveal(id: WindowID) {
    moveFocus.current = stack.states.get(id) === "open";
    windowProps(id).activate();
    const desktop = root.current!;
    const bounds = desktop.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      desktop.scrollIntoView({ block: "center", behavior: reduce ? "instant" : "smooth" });
    }
  }

  function cycle(reverse: boolean) {
    if (!stack.order.length) return;
    moveFocus.current = true;
    collapse();
    stack.cycle(reverse);
  }

  function reset(reopen?: WindowID) {
    stack.reset();
    if (reopen) stack.show(reopen);
    previous.current.clear();
    moveFocus.current = false;
  }

  return { windows: stack.states, front: stack.front, toggleRef, windowProps, reveal, cycle, deactivate: stack.deactivate, reset };
}
