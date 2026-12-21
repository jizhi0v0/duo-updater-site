import { Check, CircleCheck } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import type { DemoApp, Translate } from "@/lib/demo";
import { ActionButton } from "./ActionButton";
import { PopoverGlyph, Spinner } from "./PopoverGlyph";
import { RUNTIMES, RuntimeGlyph } from "./RuntimeMark";
import { canCancel, type RowState } from "./useDemoInstalls";

export function AppRow({
  app,
  state,
  byID,
  runtimeTags,
  t,
  onUpdate,
  onCancel,
  onMark,
  detailId,
}: {
  app: DemoApp;
  state: RowState;
  byID: boolean;
  runtimeTags: boolean;
  t: Translate;
  onUpdate: () => void;
  onCancel: () => void;
  onMark: (target: HTMLElement) => void;
  detailId?: string;
}) {
  const runtimeLabel = RUNTIMES[app.runtime].label({ Native: t("Native") });
  const row = useRef<HTMLLIElement>(null);
  const [showMark, setShowMark] = useState(true);
  const [room, setRoom] = useState(Infinity);
  const installing = state.kind === "downloading" || state.kind === "stage";
  const cancelLabel = state.kind === "stage" && state.stage === "Queued"
    ? t("Cancel queued update")
    : canCancel(state) ? t("Cancel update") : t("Installing — can’t cancel now");

  useLayoutEffect(() => {
    const element = row.current!;
    const name = element.querySelector<HTMLElement>(".pd-app-name")!;
    const line = name.parentElement!;
    const measure = () => {
      // SwiftUI's ViewThatFits drops the optional glyph before truncating a name.
      setShowMark(name.scrollWidth + 18 <= line.clientWidth);
      if (!installing) return;
      const versions = element.querySelectorAll<HTMLElement>(".pd-version-line span");
      const versionWidth = Array.from(versions).reduce((sum, part) => sum + part.scrollWidth, 0);
      // The compact caption is already rendered at 75%. Measure it once,
      // then reserve the 11px arrow and its two 4px gaps at full width.
      const demand = Math.max(name.scrollWidth, versionWidth + 19);
      // AppRow.nameFits reserves 104pt for the row and 23pt for Cancel.
      setRoom(element.clientWidth - 104 - 23 - demand);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(line);
    observer.observe(name);
    observer.observe(element);
    return () => observer.disconnect();
  }, [installing]);

  return (
    <li className="pd-row" ref={row} data-check-failed={state.kind === "failed" || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 64px PNGs sized for the 30pt slot at 2x */}
      <img className="pd-icon" src={app.icon} alt="" width={30} height={30} loading="lazy" />
      <div className="pd-text">
        <div className="pd-name-line">
          <span className="pd-app-name">{app.name}</span>
          <button
            type="button"
            hidden={!runtimeTags || !showMark}
            className={`pd-mark${detailId ? " pd-mark-open" : ""}`}
            onClick={(event) => onMark(event.currentTarget)}
            title={detailId ? undefined : t("%@ — click for details", undefined, runtimeLabel)}
            aria-label={runtimeLabel}
            aria-describedby={detailId}
            aria-expanded={!!detailId}
          >
            <RuntimeGlyph runtime={app.runtime} size={11} />
          </button>
        </div>
        <div className="pd-version-line">
          {app.hasUpdate && state.kind !== "updated" && state.kind !== "current" && state.kind !== "failed" ? (
            <>
              <span>{app.installed}</span>
              <PopoverGlyph name="version" size={11} />
              <span className="pd-version-new">{app.latest}</span>
            </>
          ) : (
            <span className="pd-installed">v{state.kind === "updated" || state.kind === "current" && app.hasUpdate ? app.latest : app.installed}</span>
          )}
        </div>
        {byID && <span className="pd-by-id" title={app.bundleID}>{t("By Bundle ID")}</span>}
      </div>
      <div className="pd-action">
        <RowAction app={app} state={state} t={t} onUpdate={onUpdate} room={room} />
        {installing && (
          <ActionButton
            className="pd-cancel"
            title={cancelLabel}
            aria-label={cancelLabel}
            disabled={!canCancel(state)}
            onClick={onCancel}
          >
            <PopoverGlyph name="cancel" size={14} />
          </ActionButton>
        )}
      </div>
    </li>
  );
}

function RowAction({ app, state, t, onUpdate, room }: {
  app: DemoApp;
  state: RowState;
  t: Translate;
  onUpdate: () => void;
  room: number;
}) {
  if (state.kind === "failed") {
    const label = t("Update check failed — click to retry");
    return state.retrying ? <Spinner label={`${app.name} · ${t("Checking")}`} /> : (
      <>
        <span className="pd-stage-label">{t("Failed")}</span>
        <ActionButton className="pd-icon-button pd-retry" disabled={state.disabled} onClick={onUpdate} title={label} aria-label={label}>
          <PopoverGlyph name="refresh" size={11.5} />
        </ActionButton>
      </>
    );
  }
  if (!app.hasUpdate || state.kind === "current") {
    return <Check className="pd-current" size={11} strokeWidth={2.4} aria-label={t("Up to date")} />;
  }
  switch (state.kind) {
    case "pending":
      return (
        <ActionButton className="pd-button pd-row-button" onClick={onUpdate}>
          {t("Update")}
        </ActionButton>
      );
    case "stage":
      return <StageLabel label={t(state.stage)} room={room} />;
    case "downloading": {
      const percent = Math.floor(state.fraction * 100);
      return (
        <span className="pd-progress" role="progressbar" aria-label={app.name} aria-valuenow={percent} title={`${percent}%`}>
          {room >= 86 ? (
            <span className="pd-bar">
              <span className="pd-bar-fill" style={{ width: `${percent}%` }} />
            </span>
          ) : (
            <svg className="pd-ring" width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
              <circle cx="7.5" cy="7.5" r="7.5" stroke="var(--pd-separator)" />
              <circle cx="7.5" cy="7.5" r="7.5" pathLength="100" stroke="var(--pd-accent)"
                strokeDasharray={`${Math.max(1, percent)} 100`} />
            </svg>
          )}
          {room >= 51 && <span className="pd-percent">{percent}%</span>}
        </span>
      );
    }
    case "updated":
      return (
        <span className="pd-stage">
          <CircleCheck className="pd-done" size={14} strokeWidth={2.2} aria-hidden="true" />
          <span className="pd-stage-label">{t("Updated")}</span>
        </span>
      );
  }
}

function StageLabel({ label, room }: { label: string; room: number }) {
  const text = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    setWidth(text.current!.scrollWidth);
  }, [label]);
  return (
    <span className="pd-stage" title={label}>
      <Spinner />
      <span className="pd-stage-label" ref={text} data-compact={room < Math.max(64, width + 20)}>{label}</span>
    </span>
  );
}
