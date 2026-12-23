import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { siNpm, siPnpm, siUv } from "simple-icons";

import type { ToolGroup, Translate } from "@/lib/demo";
import { ActionButton } from "./ActionButton";
import { PopoverGlyph, Spinner } from "./PopoverGlyph";
import { useDemoTimers } from "./useDemoTimers";

type Actions = "pending" | "running" | "done";
const marks = new Map([siNpm, siPnpm, siUv].map((icon) => [icon.title, icon]));

// The snapshot contains aggregate counts only. Give each example a stable
// identity so the CLI pane can update a single item in a menu group.
export type ExampleTool = { id: string; group: string; name: string };
type Target = ToolGroup | ExampleTool;

export function useToolGroups(groups: ToolGroup[], homebrew: number, show: (id: string) => void) {
  const [states, setStates] = useState<Record<string, Actions>>({});
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(groups);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const timers = useDemoTimers();
  const brew = useMemo(() => ({ name: "Homebrew", updates: homebrew }), [homebrew]);
  const catalog = useMemo(() => [brew, ...groups].flatMap(({ name, updates }) =>
    Array.from({ length: updates }, (_, i) => ({
      id: name + "-" + i, group: name, name: "demo-" + name.toLowerCase() + "-" + String(i + 1).padStart(2, "0"),
    }))), [brew, groups]);

  function targets(target?: Target) {
    if (!target) return catalog.filter(item => item.group !== brew.name);
    if ("id" in target) return [target];
    return catalog.filter(item => item.group === target.name);
  }
  function stateOf(target?: Target): Actions {
    const items = targets(target);
    if (items.some(item => states[item.id] === "running")) return "running";
    return items.every(item => states[item.id] === "done") ? "done" : "pending";
  }
  function countOf(target?: Target) {
    return targets(target).filter(item => states[item.id] !== "done").length;
  }
  const pending = groups.filter(group => stateOf(group) !== "done");

  function update(target?: Target) {
    const jobs = targets(target).filter(item => !states[item.id]);
    if (!jobs.length) return;
    setStates(prev => ({ ...prev, ...Object.fromEntries(jobs.map(({ id }) => [id, "running" as const])) }));
    for (const { id } of jobs) {
      timers.start(id, 2400, () => setStates(prev => ({ ...prev, [id]: "done" })));
    }
  }

  function cancel(target?: Target) {
    const ids = targets(target).filter(item => states[item.id] === "running").map(item => item.id);
    ids.forEach(timers.cancel);
    setStates(prev => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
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
    catalog, brew, countOf, show, count: countOf(), state: stateOf(),
    close,
  } as const;
}

export type Groups = ReturnType<typeof useToolGroups>;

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
            const { name } = group;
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
                  <button className="pd-tool-link" type="button" title={t("Show in Window")}
                    onClick={() => tools.show(name)}>{t(name)}</button>
                  <span className="pd-tool-status">
                    {state === "done" ? t("Up to date") : state === "running" ? t("Installing") : t("%lld updates", tools.countOf(group))}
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

export function ToolRow({ icon, title, state, pending, running, t, onUpdate, onCancel, onShow, tools }: {
  icon: React.ReactNode;
  title: string;
  state: Actions;
  pending: string;
  running: string;
  t: Translate;
  onUpdate: () => void;
  onCancel: () => void;
  onShow: () => void;
  tools?: Groups;
}) {
  const toggle = t(tools?.open ? "Hide groups" : "Show groups");
  return (
    <div className="pd-tool" data-expanded={tools?.open}>
      <span className="pd-tool-icon" aria-hidden="true">{icon}</span>
      <div className="pd-tool-text">
        <span className="pd-tool-title">
          <button type="button" title={t("Show in Window")} className="pd-tool-link" onClick={onShow}>{title}</button>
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
      <GroupAction state={state} t={t} update={onUpdate} cancel={onCancel} />
    </div>
  );
}
