import type { ComponentPropsWithoutRef } from "react";

// React detaches the ref just before removing or disabling the button.
// Wait for the replacement to mount, and respect any intervening focus move.
function followAction(button: HTMLButtonElement | null) {
  if (!button) return;
  return () => {
    if (!button.matches(":focus-visible")) return;
    const panel = button.closest<HTMLElement>(".pd-panel");
    const row = button.closest(".pd-action, .pd-tool");
    queueMicrotask(() => {
      if (!panel?.isConnected || panel.inert || (button.isConnected && !button.disabled)) return;
      // Some engines leave focus on a button when it becomes disabled.
      const active = document.activeElement;
      if (active !== document.body && active !== button) return;
      const next = row?.querySelector<HTMLButtonElement>(".pd-cancel:enabled, .pd-row-button:enabled");
      const fallback = panel.querySelector<HTMLButtonElement>(".pd-tools-page:not([inert]) .pd-tools-back, .pd-sort-trigger");
      (next?.isConnected && !next.closest("[inert]") ? next : fallback)?.focus({ preventScroll: true });
    });
  };
}

type Props = Omit<ComponentPropsWithoutRef<"button">, "type" | "onClick"> & { onClick: () => void };

export function ActionButton({ onClick, ...props }: Props) {
  return (
    <button
      {...props}
      type="button"
      ref={props.disabled ? undefined : followAction}
      onClick={(event) => {
        // Update and Cancel can occupy the same spot. Accept just the
        // first click of a multi-click or a keyboard activation (detail 0).
        if (event.detail <= 1) onClick();
      }}
    />
  );
}
