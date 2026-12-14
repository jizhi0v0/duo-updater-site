import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { siNpm, siPnpm, siUv } from "simple-icons";

import type { ToolGroup, Translate } from "@/lib/demo";
import { ActionButton } from "./ActionButton";
import { PopoverGlyph, Spinner } from "./PopoverGlyph";
import { useDemoTimers } from "./useDemoTimers";

type Actions = "pending" | "running" | "done";
const marks = new Map([siNpm, siPnpm, siUv].map((icon) => [icon.title, icon]));

export function useToolGroups(groups: ToolGroup[]) {
  const [states, setStates] = useState<Record<string, Actions>>({});
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(groups);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const timers = useDemoTimers();

  const stateOf = ({ name }: ToolGroup) => states[name] ?? "pending";
  const pending = groups.filter((group) => stateOf(group) !== "done");
  const running = pending.some((group) => stateOf(group) === "running");

  function update(group?: ToolGroup) {
    for (const item of group ? [group] : pending) {
      const { name } = item;
      if (stateOf(item) !== "pending") continue;
      setStates((prev) => ({ ...prev, [name]: "running" }));
      timers.start(name, 2400, () => {
        setStates((prev) => ({ ...prev, [name]: "done" }));
      });
    }
  }

  function cancel(group?: ToolGroup) {
    for (const item of group ? [group] : pending) {
      if (stateOf(item) !== "running") continue;
      const { name } = item;
      timers.cancel(name);
      setStates((prev) => ({ ...prev, [name]: "pending" }));
    }
  }

  function close(restoreFocus = false) {
    // After the last update the disclosure disappears as the page closes.
    const button = trigger.current;
    if (restoreFocus || (!pending.length && document.activeElement === button)) {
      const next = pending.length ? button : button?.closest(".pd-panel")?.querySelector<HTMLButtonElement>(".pd-sort-trigger");
      next?.focus({ preventScroll: true });
    }
    setOpen(false);
  }

  // Hold the groups through the closing slide. Refresh the snapshot on
  // the next open, after completed rows have left the pending list.
  function toggle() {
    if (open) return close();
    setRows(pending);
    setOpen(true);
  }

  return {
    query, setQuery, stateOf, update, cancel, trigger, open, rows, toggle,
    count: pending.reduce((count, group) => count + group.updates, 0),
    state: running ? "running" : pending.length ? "pending" : "done",
    close,
  } as const;
}

type Groups = ReturnType<typeof useToolGroups>;

function GroupAction({ state, update, cancel, t }: {
  state: Actions;
  update: () => void;
  cancel?: () => void;
  t: Translate;
}) {
  if (state === "done") return null;
  if (state === "pending") {
    return (
      <ActionButton className="pd-button pd-row-button" onClick={update}>
        {t("Update")}
      </ActionButton>
    );
  }
  return (
    <span className="pd-stage">
      <Spinner />
      {cancel && (
        <ActionButton className="pd-cancel" onClick={cancel} aria-label={t("Cancel update")}>
          <PopoverGlyph name="cancel" size={14} />
        </ActionButton>
      )}
    </span>
  );
}

export function ToolGroups({ tools, t, matches }: {
  tools: Groups;
  t: Translate;
  matches: (label: string) => boolean;
}) {
  const { open, rows, query, stateOf, close, update, cancel, trigger } = tools;
  const back = useRef<HTMLButtonElement>(null);
  const visible = rows.filter((group) => matches(t(group.name)));
  useEffect(() => {
    if (open && document.activeElement === trigger.current) back.current?.focus({ preventScroll: true });
  }, [open, trigger]);

  return (
    <div
      className="pd-tools-page"
      inert={!open}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }}
    >
      <button
        type="button"
        ref={back}
        className="pd-tools-back"
        title={t("Hide groups")}
        onClick={(event) => close(event.detail === 0)}
      >
        <ChevronLeft size={11} strokeWidth={2.6} aria-hidden="true" />
        <PopoverGlyph name="terminal" size={16} />
        {t("Other tools")}
      </button>
      {visible.length === 0 && query.trim() ? (
        <div className="pd-no-tools">
          <p className="pd-empty-title">{t("noResults", undefined, query.trim())}</p>
        </div>
      ) : (
        <ul>
          {visible.map((group) => {
            const { name, updates } = group;
            const icon = marks.get(name);
            const state = stateOf(group);
            return (
              <li className="pd-tool" key={name}>
                {icon ? (
                  <span className="pd-group-icon" style={{ color: `#${icon.hex}` }}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                      <path d={icon.path} />
                    </svg>
                  </span>
                ) : (
                  <span className="pd-tool-icon"><PopoverGlyph name="terminal" size={18} /></span>
                )}
                <div className="pd-tool-text">
                  <span>{t(name)}</span>
                  <span className="pd-tool-status">
                    {state === "done" ? t("Up to date") : state === "running" ? t("Installing") : t("%lld updates", updates)}
                  </span>
                </div>
                <GroupAction state={state} update={() => update(group)} cancel={() => cancel(group)} t={t} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ToolRow({ icon, title, state, pending, running, t, onUpdate, tools }: {
  icon: React.ReactNode;
  title: string;
  state: Actions;
  pending: string;
  running: string;
  t: Translate;
  onUpdate: () => void;
  tools?: Groups;
}) {
  const toggle = t(tools?.open ? "Hide groups" : "Show groups");
  return (
    <div className="pd-tool" data-expanded={tools?.open}>
      <span className="pd-tool-icon" aria-hidden="true">{icon}</span>
      <div className="pd-tool-text">
        <span className="pd-tool-title">
          {title}
          {tools && (tools.open || tools.count > 0) && (
            <button
              ref={tools.trigger}
              className="pd-groups-toggle"
              type="button"
              onClick={tools.toggle}
              aria-expanded={tools.open}
              title={toggle}
              aria-label={toggle}
            >
              {tools.open ? <ChevronLeft size={12} strokeWidth={2.6} /> : <ChevronRight size={12} strokeWidth={2.6} />}
            </button>
          )}
        </span>
        <span className="pd-tool-status">{state === "pending" ? pending : state === "running" ? running : t("Up to date")}</span>
      </div>
      <GroupAction state={state} t={t} update={onUpdate} cancel={tools && (() => tools.cancel())} />
    </div>
  );
}
