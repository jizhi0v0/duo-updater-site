"use client";

import {
  Coffee,
  RefreshCw,
  Check,
} from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import dynamic from "next/dynamic";
import { matcher } from "./matcher";
import { appActions, type ExampleOpener, type Destination } from "./appActions";
import type { ReleaseHistory } from "@/lib/changelog";
import type { UtilityID } from "./desktop-types";
import { useDemoDesktop } from "./useDemoDesktop";
import { useXcodeDownload } from "./settings/useXcodeDownload";
import { ExampleSheet } from "./settings/ExampleAction";
import type { Page } from "./settings/catalog";
import type { AppString, AppStrings, DemoApp, DemoData } from "@/lib/demo";

import { shapeCallout } from "@duoupdater/glass/callout";
import { Alert } from "@duoupdater/glass/overlays";
import { GlassHighlights } from "@duoupdater/glass/react";
import { WallpaperRefraction, type RefractionBounds } from "@duoupdater/glass/refraction";
import { ActionButton } from "./ActionButton";
import { AppRow } from "./AppRow";
import { CheckFailures } from "./CheckFailures";
import { ToolGroups, ToolRow, useToolGroups } from "./ToolGroups";
import { PopoverGlyph, Spinner } from "./PopoverGlyph";
import { RUNTIMES, RuntimeGlyph } from "./RuntimeMark";
import { SortMenu } from "./SortMenu";
import { useAppList } from "./useAppList";
import { ignored, skipped, type Transfer } from "./useDemoInstalls";

import "@duoupdater/glass/material.css";
import "./demo.css";

// The menu bar and popover follow App/Sources/MenuContentView.swift. Each
// visit starts with a fresh copy of the demo state and local install queue.

const SettingsWindow = dynamic(() => import("./settings/SettingsWindow"), { ssr: false });

const Workbench = dynamic(() => import("./workbench/Workbench"), { ssr: false });
const UtilityWindow = dynamic(() => import("./windows/UtilityWindow"), { ssr: false });
const utilities: UtilityID[] = ["changes", "releases", "network", "report"];

const interval = { second: 1, minute: 60, hour: 3600, day: 86400 };
function timeUnit(seconds: number) {
  return seconds < 60 ? "second" : seconds < 3600 ? "minute" : seconds < 86400 ? "hour" : "day";
}

// MenuContentView.checkedAgo uses short forms where the narrow translation
// would look like a negative count in the header.
function checkedAgo(seconds: number, locale: string, justNow: string) {
  if (seconds < 5) return justNow;
  const unit = timeUnit(seconds);
  const value = -Math.floor(seconds / interval[unit]);
  const narrow = new Intl.RelativeTimeFormat(locale, { style: "narrow" }).format(value, unit);
  return /^[-−]/.test(narrow)
    ? new Intl.RelativeTimeFormat(locale, { style: "short" }).format(value, unit)
    : narrow;
}

// Only this small piece of the header ticks. Announce check results to
// assistive technology once, without rereading each change of elapsed time.
function CheckStatus({ message, expanded, refreshing, lastCheck, locale, justNow }: {
  message: string;
  expanded: boolean;
  refreshing: boolean;
  lastCheck: number | null;
  locale: string;
  justNow: string;
}) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!expanded || refreshing || lastCheck === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      const elapsed = time - lastCheck;
      const unit = interval[timeUnit(elapsed / 1000)] * 1000;
      const delay = elapsed < 5000 ? 5000 - elapsed : unit - elapsed % unit;
      timer = setTimeout(tick, delay);
    };
    tick();
    return () => clearTimeout(timer);
  }, [expanded, refreshing, lastCheck]);

  // Closing stops the clock but keeps its last reading through the fade.
  const elapsed = lastCheck === null ? 0 : (now - lastCheck) / 1000;
  const suffix = refreshing ? "" : ` · ${checkedAgo(elapsed, locale, justNow)}`;
  return (
    <span className="pd-status" title={message + suffix}>
      <span aria-live="polite">{message}</span>{suffix}
    </span>
  );
}

function MenuBadge({ count }: { count: number }) {
  const id = useId();
  return (
    <svg className="pd-badge" width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
      <mask id={id}>
        <circle cx="6.5" cy="6.5" r="6.5" fill="white" />
        <text x="6.5" y="9.25" textAnchor="middle" fill="black" fontSize={count < 10 ? 9 : 8}>
          {Math.min(count, 99)}
        </text>
      </mask>
      <rect width="13" height="13" fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}

// Let CSS select the wallpaper for the current appearance. A hidden demo
// must not fetch its desktop background on phones.
function useDesktopBoot() {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"pending" | "loading" | "ready">("pending");

  useLayoutEffect(() => {
    const node = ref.current!;
    const image = new Image();
    const appearance = window.matchMedia("(prefers-color-scheme: dark)");
    const observer = new ResizeObserver(start);
    let timeout: number;

    function clear() {
      observer.disconnect();
      appearance.removeEventListener("change", loadWallpaper);
      window.clearTimeout(timeout);
      image.onload = image.onerror = null;
    }

    function finish() {
      clear();
      setPhase("ready");
    }

    function loadWallpaper() {
      const url = getComputedStyle(node).backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
      if (!url || !node.offsetWidth) return finish();
      image.src = url;
    }

    function start() {
      if (!node.offsetWidth) return;
      observer.disconnect();
      // Don't replay the boot screen if hydration missed its deadline.
      const cover = node.querySelector(".pd-boot")!;
      if (getComputedStyle(cover).visibility === "hidden") return finish();
      setPhase("loading");
      timeout = window.setTimeout(finish, 4000);
      image.onload = image.onerror = finish;
      appearance.addEventListener("change", loadWallpaper);
      loadWallpaper();
    }

    observer.observe(node);
    start();
    return clear;
  }, []);

  return { ref, phase };
}

export default function PopoverDemo({
  data,
  strings,
  languageTag,
  releases,
}: {
  data: DemoData;
  strings: AppStrings;
  languageTag: string;
  releases: ReleaseHistory | null;
}) {
  const plural = useMemo(() => new Intl.PluralRules(languageTag), [languageTag]);
  const t = useCallback(
    (key: string, n?: number, s?: string) => {
      const entry: AppString | undefined = strings[key];
      let text: string;
      if (entry === undefined) text = key;
      else if (typeof entry === "string") text = entry;
      else text = entry[plural.select(n ?? 0)] ?? entry.other ?? key;
      return text.replace("{n}", String(n ?? "")).replace("{s}", () => s ?? "");
    },
    [strings, plural],
  );

  const [quit, setQuit] = useState<"running" | "confirm" | "waiting" | "exited">("running");
  const [seenNotes, markSeen] = useState(false);
  const [question, ask] = useState({ title: "", automatic: false, relaunch: false });
  const [report, selectReport] = useState<{ event: Transfer; revision: number }>();
  const list = useAppList(data.apps, languageTag, quit !== "running", event => {
    const closed = desktop.windows.get("report") === "closed";
    selectReport(previous => !closed && previous?.event === event ? previous
      : { event, revision: (previous?.revision ?? 0) + 1 });
    desktop.reveal("report");
  });
  const download = useXcodeDownload(list.change);
  const { stateOf, install, cancel, inBatch, canCancelBatch, prefs, change, lastCheck, order, setOrder,
    round, failedIDs, waiting, outstanding, failed, canCheck, check, retry, tracked } = list;
  const { ref: desktopRef, phase } = useDesktopBoot();
  // If the client bundle fails, the server-rendered demo is a static preview.
  const preview = phase === "pending";
  const [expanded, setExpanded] = useState(true);
  const [target, setTarget] = useState<Destination>();
  const [settingsPage, setPage] = useState<{ page: Page["id"] }>();
  const [handoff, setHandoff] = useState<{ app: DemoApp; title: string; open: boolean }>();
  const restart = useRef<HTMLButtonElement>(null);
  const reopening = useRef(false);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [menuBounds, setMenuBounds] = useState<RefractionBounds | null>(null);
  const refreshing = round === "all";
  const tools = useToolGroups(data.toolGroups, data.homebrewUpdates ?? 0, id => openWindow({ tab: "CLI", id }));
  const brewUpdates = tools.countOf(tools.brew);
  const brew = tools.stateOf(tools.brew);
  const [detail, setDetail] = useState<{ app: DemoApp; target: HTMLElement } | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const detailId = useId();
  const bubbleRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<SVGPathElement>(null);
  const { visible, byID, groups, searching } = list.sections(query, showAll);

  const statusBase = refreshing
    ? t("Checking %lld apps…", tracked.length)
    : outstanding.length > 0
      ? t("%lld updates available", outstanding.length)
      : failed.length
        ? t("%lld of %lld apps not checked", failed.length).replace("{n}", String(tracked.length))
        : t("%lld apps · up to date", tracked.length);
  // Tool groups run from their own buttons, independently of the app batch.
  const canUpdateAll = waiting.length > 1 && !round;

  // The runtime card closes the way a macOS popover does: a click elsewhere,
  // Escape, or the list moving out from under it.
  useEffect(() => {
    if (!detail) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape" || event.isComposing) return;
        // Dismissing the card must not also clear the focused search field.
        event.preventDefault();
      }
      if (event.target instanceof Node && bubbleRef.current?.contains(event.target)) return;
      if (event.type === "pointerdown" && event.target instanceof Element && event.target.closest(".pd-mark")) return;
      if (event.type === "focusin" && event.target === detail.target) return;
      setDetail(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", close);
    };
  }, [detail]);

  const openDetail = (app: DemoApp, target: HTMLElement) => {
    if (detail?.app.bundleID === app.bundleID) {
      setDetail(null);
      return;
    }
    setDetail({ app, target });
  };

  // A retry can move a row between source sections without changing
  // either the total row count or its index in the ungrouped list.
  const detailIndex = detail ? Array.from(groups.values()).flat().indexOf(detail.app) : -1;
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const bubble = bubbleRef.current;
    const outline = outlineRef.current;
    const desktop = panel?.parentElement;
    if (!detail || !panel || !bubble || !outline || !desktop) return;
    // The tip overlaps the padded hit area by 1.5pt.
    const gap = 9.5;
    const position = () => {
      if (!detail.target.getClientRects().length) {
        setDetail(null);
        return;
      }
      const bounds = desktop.getBoundingClientRect();
      const origin = panel.getBoundingClientRect();
      const mark = detail.target.getBoundingClientRect();
      // Match the whole-point callout origins observed in AppKit. Snap
      // relative to the panel even in a fractional grid.
      const center = origin.left + Math.ceil(mark.left + mark.width / 2 - origin.left);
      const left = Math.max(
        bounds.left + 6,
        Math.min(center - bubble.offsetWidth / 2, bounds.right - bubble.offsetWidth - 6),
      );
      const above =
        mark.bottom + gap + bubble.offsetHeight > bounds.bottom - 6 &&
        mark.top - gap - bubble.offsetHeight >= bounds.top + 6;
      bubble.style.left = `${left - origin.left}px`;
      const top = above ? mark.top - gap - bubble.offsetHeight : mark.bottom + gap;
      bubble.style.top = `${Math.ceil(top - origin.top)}px`;
      shapeCallout(bubble, outline, center - left, above);
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(desktop);
    observer.observe(panel);
    observer.observe(bubble);
    observer.observe(detail.target);
    return () => observer.disconnect();
  }, [detail, detailIndex, visible.length, failedIDs]);

  const badge =
    outstanding.length + (prefs.notifyHomebrew && brew !== "done" ? brewUpdates : 0) + (prefs.notifyCLITools ? tools.count : 0);
  const searchValue = tools.open ? tools.query : query;
  const setSearch = tools.open ? tools.setQuery : setQuery;
  const placeholder = t(tools.open ? "Search tools" : "Search apps");
  const collapse = () => {
    setDetail(null);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) tools.close();
    setExpanded(false);
  };
  const desktop = useDemoDesktop(desktopRef, collapse);
  const { windows, toggleRef, windowProps, reveal } = desktop;
  const exited = quit === "exited";
  const installing = list.busy || tools.state === "running" || brew === "running" || !!download.active;
  function exit(relaunch: boolean) {
    list.stopChecks();
    collapse();
    desktop.reset(relaunch ? "settings" : undefined);
    setTarget(undefined);
    setPage(relaunch ? { page: "general" } : undefined);
    setHandoff(undefined);
    selectReport(undefined);
    setQuery("");
    tools.setQuery("");
    tools.close();
    setShowAll(false);
    setQuit(relaunch ? "running" : "exited");
  }
  function requestQuit(relaunch = false) {
    if (!installing) return exit(relaunch);
    const names = [
      ...list.apps.filter(app => list.installing.includes(app.bundleID)).map(app => app.name),
      ...new Set(tools.catalog.filter(tool => tools.stateOf(tool) === "running").map(tool => tool.group)),
      ...(download.active ? ["Xcode " + download.active.version] : []),
    ];
    const title = !names.length || names.length > 5 ? t("Updates are installing.")
      : t(names.length === 1 ? "%@ is installing." : "%@ are installing.", undefined, new Intl.ListFormat(languageTag).format(names));
    ask({ title, automatic: list.automatic, relaunch });
    setQuit("confirm");
  }
  function waitForUpdates(stopAutomatic: boolean) {
    list.stopChecks();
    if (stopAutomatic) list.stopAutomatic();
    setQuit("waiting");
  }
  useLayoutEffect(() => {
    if (exited) restart.current?.focus({ preventScroll: true });
    if (quit === "running" && reopening.current) {
      reopening.current = false;
      toggleRef.current?.focus({ preventScroll: true });
    }
  }, [quit, exited, toggleRef]);

  function shortcut(event: React.KeyboardEvent) {
    if (exited || event.defaultPrevented || event.nativeEvent.isComposing || event.altKey) return;
    const command = event.metaKey || event.ctrlKey;
    const cycle = !command && event.key === "F6";
    const settings = command && !event.shiftKey && event.key === ",";
    const find = command && !event.shiftKey && event.key.toLowerCase() === "f";
    if (!cycle && !settings && !find) return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (quit !== "running" || target.closest("dialog, .dg-form-popup, [role=menu]") ||
      event.currentTarget.querySelector('dialog[open], .dg-surface[data-drag], [aria-haspopup][aria-expanded="true"]')) {
      // Some menus keep focus on the trigger. Even the browser's default
      // F6 action would blur it and dismiss the menu in Firefox.
      event.preventDefault();
      return;
    }
    if (cycle && desktop.front) {
      event.preventDefault();
      if (!event.repeat) desktop.cycle(event.shiftKey);
    } else if (settings) {
      event.preventDefault();
      if (!event.repeat) openSettings();
    } else if (find) {
      const scope = expanded ? panelRef.current : target.closest(".pd-workspace");
      const input = scope?.querySelector<HTMLInputElement>('input[type="search"]');
      if (!input) return;
      event.preventDefault();
      if (input.closest("[inert]")) scope?.querySelector<HTMLButtonElement>(".dg-sidebar-toggle")?.click();
      else { input.focus({ preventScroll: true }); input.select(); }
    }
  }
  function openWindow(destination?: Destination) {
    setTarget(destination);
    reveal("main");
  }
  function openSettings(page?: Page["id"]) {
    setPage(page && { page });
    reveal("settings");
  }
  const openExample: ExampleOpener = (app, action) => {
    setHandoff({ app, title: t(action), open: true });
  };
  // Keep the current page in place until it is hidden. Reopening during
  // the fade cancels dismissal and keeps the tools page on screen.
  const finishDismissal = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (!expanded && event.target === event.currentTarget && event.propertyName === "visibility") {
      tools.close();
    }
  };

  return (
    <div
      className="pd-desktop"
      data-dg-desktop=""
      ref={desktopRef}
      role={preview ? "img" : undefined}
      aria-label={preview ? `DuoUpdater · ${statusBase}` : undefined}
      inert={phase === "loading"}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          collapse();
          desktop.deactivate();
        }
      }}
      onKeyDownCapture={(event) => {
        // A held key must not activate the next button or dismiss the next layer.
        if (!event.repeat || event.nativeEvent.isComposing) return;
        if (event.key === "Escape" || (event.key === "Enter" && event.target instanceof HTMLButtonElement)) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onKeyDown={(event) => {
        shortcut(event);
        if (event.key === "Tab" && detail) setDetail(null);
        if (event.defaultPrevented || event.key !== "Escape" || !expanded || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (detail) setDetail(null);
        else if (searchValue && event.target instanceof HTMLInputElement && event.target.type === "search") setSearch("");
        else if (tools.open) tools.close();
        else {
          collapse();
          toggleRef.current?.focus({ preventScroll: true });
        }
      }}
    >
      <div className="pd-boot" data-phase={phase} aria-hidden="true">
        <div className="pd-boot-screen">
          <svg viewBox="0 0 24 24">
            <path d={RUNTIMES.native.path} />
          </svg>
          <div className="pd-boot-track" />
        </div>
      </div>
      {windows.has("settings") && <SettingsWindow frame={windowProps("settings")}
        t={t} locale={languageTag} prefs={prefs} apps={list.apps} target={settingsPage}
        download={download} report={list.report} failures={list.events.filter(event => event.status === "Failed")}
        relaunch={() => requestQuit(true)}
        lastCheck={lastCheck} brewInstalled={data.homebrewUpdates !== null} change={change} />}
      {windows.has("main") && <Workbench frame={windowProps("main")}
        t={t} locale={languageTag} list={list} data={data} tools={tools} target={target}
        show={openWindow} openExample={openExample} openSettings={openSettings} />}
      {utilities.map(id => windows.has(id) && <UtilityWindow key={id} kind={id} frame={windowProps(id)}
        t={t} locale={languageTag} list={list} data={data} releases={releases} report={report} show={openWindow} />)}
      {exited && <button type="button" ref={restart} className="pd-relaunch" onClick={() => {
        reopening.current = true;
        setQuit("running");
        setExpanded(true);
      }}>
        <img src="/demo/updater.png" width={56} height={56} alt="" />
        {t("Relaunch DuoUpdater")}
      </button>}
      <Alert open={quit === "confirm" || (quit === "waiting" && installing)} title={quit === "waiting" ? "DuoUpdater" : question.title}
        onAfterClose={() => {
          // General can take focus only once the modal has released it.
          if (quit === "waiting") exit(question.relaunch);
        }}
        message={quit === "waiting" ? <><Spinner /> {t("DuoUpdater will quit when the current updates finish.")}</>
          : question.automatic ? t("quit.stop") : t("demo.notice")} onCancel={() => setQuit("running")}>
        {quit === "confirm" && <>
          <button type="button" className="dg-button" data-primary="" onClick={() => waitForUpdates(false)}>{t("Quit When Done")}</button>
          {question.automatic && <button type="button" className="dg-button" data-danger=""
            onClick={() => waitForUpdates(true)}>{t("Stop Automatic Updates and Quit")}</button>}
        </>}
        <button type="button" className="dg-button" data-initial-focus="" onClick={() => setQuit("running")}>{t("Don’t Quit")}</button>
      </Alert>
      {handoff && <ExampleSheet t={t} title={handoff.title} open={handoff.open}
        dismiss={() => setHandoff({ ...handoff, open: false })}>
        <strong>{handoff.app.name}</strong> · {handoff.app.installed}
      </ExampleSheet>}
      <WallpaperRefraction target={panelRef} />
      {expanded && menuBounds && <WallpaperRefraction target={menuBounds} band={12} />}
      <div className="pd-menubar" inert={preview || exited}>
        <span className="pd-menubar-apple" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="13" height="13">
            <path d={RUNTIMES.native.path} />
          </svg>
        </span>
        <span className="pd-menubar-spacer" />
        {!exited && <button
          type="button"
          className="pd-menubar-item"
          ref={toggleRef}
          aria-label={prefs.hideDockIcon ? `DuoUpdater · ${badge}` : "DuoUpdater"}
          aria-expanded={expanded}
          onClick={() => {
            if (expanded) collapse();
            else { setExpanded(true); desktop.deactivate(); }
          }}
        >
          {round && prefs.animateMenuBarIcon ? <Spinner /> : prefs.hideDockIcon && badge > 0 ? <MenuBadge count={badge} /> : <RefreshCw size={14} strokeWidth={2} />}
        </button>}
      </div>

      <div
        className="pd-panel dg-window"
        ref={panelRef}
        inert={!expanded}
        onTransitionEnd={finishDismissal}
        onTransitionCancel={finishDismissal}
        role="region"
        aria-label="DuoUpdater"
        onMouseDown={(event) => {
          // A mouse click on a native control doesn't take search focus.
          if (event.target instanceof Element && event.target.closest("button, .pd-checkbox") &&
            document.activeElement?.matches(".pd-search input")) {
            event.preventDefault();
          }
        }}
      >
        <GlassHighlights />
        <div className="pd-content dg-content" inert={preview}>
          <header className="pd-header">
            <div className="pd-title-row">
              <div className="pd-title">
                <span className="pd-name">DuoUpdater</span>
                <ActionButton className="pd-self" data-seen={seenNotes || undefined} onClick={() => { markSeen(true); reveal("changes"); }}
                  aria-label={t("What's New")} title={t("What's New — DuoUpdater's own release notes")}>
                  <span>v{data.selfVersion}</span>
                  <PopoverGlyph name="sparkle" size={11} />
                </ActionButton>
              </div>
              <div className="pd-header-tools">
                <ActionButton
                  className="pd-icon-button"
                  onClick={() => { setDetail(null); check("all"); }}
                  disabled={!canCheck}
                  title={t("Rescan and check for updates")}
                  aria-label={t("Rescan and check for updates")}
                >
                  {round ? <Spinner /> : <PopoverGlyph name="refresh" size={14} />}
                </ActionButton>
                <ActionButton
                  className="pd-icon-button"
                  title={t("Settings")}
                  aria-label={t("Settings")}
                  onClick={() => openSettings()}
                >
                  <PopoverGlyph name="settings" size={16} />
                </ActionButton>
              </div>
            </div>
            <div className="pd-status-row">
              <CheckStatus
                message={statusBase}
                expanded={expanded}
                refreshing={refreshing}
                lastCheck={lastCheck}
                locale={languageTag}
                justNow={t("just now")}
              />
              {inBatch || canUpdateAll ? (
                <ActionButton
                  className={inBatch ? "pd-button pd-batch-cancel" : "pd-button"}
                  inert={tools.open}
                  disabled={inBatch && !canCancelBatch}
                  onClick={() => {
                    if (inBatch) cancel();
                    else install(waiting, true);
                  }}
                >
                  {inBatch ? t(canCancelBatch ? "Cancel All" : "Finishing…") : t("Update All")}
                </ActionButton>
              ) : (
                <span className="pd-button-placeholder" />
              )}
            </div>
          </header>

          {failed.length > 0 && !refreshing && (
            <CheckFailures
              apps={failed}
              languageTag={languageTag}
              retrying={round === "failed"}
              disabled={!canCheck}
              show={() => {
                tools.close();
                setQuery("");
                setShowAll(true);
                requestAnimationFrame(() => panelRef.current?.querySelector("[data-check-failed]")?.scrollIntoView({ block: "nearest" }));
              }}
              retry={() => check("failed")}
              t={t}
            />
          )}

          {(data.apps.length > 8 || searching) && (
            <div className="pd-search dg-field">
              <PopoverGlyph name="search" size={14} />
              <input
                type="search"
                value={searchValue}
                placeholder={placeholder}
                aria-label={placeholder}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setDetail(null);
                }}
              />
            </div>
          )}

          <div
            className="pd-pages"
            style={tools.open ? { gridTemplateRows: `0fr ${Math.min(380, 30 + 47 * tools.rows.length)}px` } : undefined}
          >
            <div className="pd-apps" inert={tools.open}>
              {visible.length === 0 ? (
                <div className="pd-empty">
                  {searching ? (
                    <PopoverGlyph name="search" size={40} />
                  ) : failed.length ? (
                    <PopoverGlyph name="unknown" size={40} />
                  ) : (
                    <PopoverGlyph name="verified" size={40} />
                  )}
                  <p className="pd-empty-title">
                    {searching ? t("noResults", undefined, query.trim()) : t(failed.length ? "No updates found" : "Everything is up to date")}
                  </p>
                  <p className="pd-empty-hint">
                    {searching ? t("noResultsHint") : t(failed.length ? "Some apps could not be checked — see above." : "Toggle “Show all” to see every app.")}
                  </p>
                </div>
              ) : (
                <div className="pd-list" key={`${query}-${showAll}-${order.sort}-${order.group}`} onScroll={() => setDetail(null)}>
                  {Array.from(groups, ([source, apps]) => {
                    if (!apps.length) return null;
                    return (
                      <section key={source}>
                        {source && (
                          <div className="pd-group">
                            {t(source)}
                            <span>{apps.length}</span>
                          </div>
                        )}
                        <ul>
                          {apps.map((app) => (
                            <AppRow
                              key={app.bundleID}
                              app={app}
                              actions={appActions(app, list, t, openWindow, openExample)}
                              onShow={() => openWindow({ tab: "Apps", id: app.bundleID })}
                              starred={searching && prefs.starred.includes(app.bundleID)}
                              muted={ignored(prefs, app) ? t("Ignored (row status)") :
                                skipped(prefs, app) ? t("Skipped (row status)") : undefined}
                              disabled={!!round}
                              runtimeTags={prefs.appRuntimeTags}
                              state={stateOf(app)}
                              byID={byID?.has(app) ?? false}
                              t={t}
                              onUpdate={() => failedIDs.has(app.bundleID) ? retry(app) : install([app])}
                              onCancel={() => cancel(app)}
                              onMark={(target) => openDetail(app, target)}
                              detailId={detail?.app.bundleID === app.bundleID ? detailId : undefined}
                            />
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
            {data.toolGroups.length > 0 && (
              <ToolGroups
                tools={tools}
                t={t}
                matches={matcher(tools.query.trim(), languageTag)}
              />
            )}
          </div>

          <div className="pd-cli">
            {tools.brew.updates > 0 && (
              <ToolRow
                icon={<Coffee size={15} strokeWidth={1.6} />}
                title="Homebrew"
                state={brew}
                pending={t("%lld updates", brewUpdates)}
                running={t("Running brew upgrade…")}
                t={t}
                onUpdate={() => tools.update(tools.brew)}
                onCancel={() => tools.cancel(tools.brew)}
                onShow={() => tools.show(tools.brew.name)}
              />
            )}
            {data.toolGroups.length > 0 && (
              <ToolRow
                icon={<PopoverGlyph name="terminal" size={16} />}
                title={t("Other tools")}
                state={tools.state}
                tools={tools}
                pending={t("%lld updates", tools.count)}
                running={t("Installing")}
                t={t}
                onUpdate={() => tools.update()}
                onCancel={() => tools.cancel()}
                onShow={() => tools.show(data.toolGroups[0].name)}
              />
            )}
          </div>

          <footer className="pd-footer">
            <label className="pd-checkbox">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(event) => {
                  setDetail(null);
                  setShowAll(event.target.checked);
                }}
              />
              <span className="pd-checkbox-box" aria-hidden="true">
                <Check size={10} strokeWidth={3.2} />
              </span>
              <span className="pd-checkbox-label">{t("Show all")}</span>
            </label>
            <SortMenu value={order} onChange={setOrder} onBounds={setMenuBounds} t={t} />
            <span className="pd-footer-tools">
              <ActionButton className="pd-icon-button" onClick={() => reveal("releases")}
                aria-label={t("Release Log")} title={t("Release Log — when the apps you track shipped each version")}>
                <PopoverGlyph name="releases" size={13} />
              </ActionButton>
              <ActionButton className="pd-icon-button" onClick={() => reveal("network")}
                aria-label={t("Network")} title={t("Network — what keeping these apps updated has cost, and every request behind it")}
              >
                <PopoverGlyph name="network" size={13} />
              </ActionButton>
              <ActionButton className="pd-icon-button" title={t("Open Window — release notes and settings")}
                aria-label={t("Open Window — release notes and settings")} onClick={() => openWindow()}>
                <PopoverGlyph name="window" size={13} />
              </ActionButton>
              <ActionButton className="pd-icon-button" aria-label={t("Quit")} title={t("Quit")} onClick={requestQuit}>
                <PopoverGlyph name="power" size={13} />
              </ActionButton>
            </span>
          </footer>
        </div>

        {detail && (
          <div
            className="pd-bubble dg-callout"
            ref={bubbleRef}
            id={detailId}
            role="tooltip"
          >
            <svg className="dg-callout-edge" aria-hidden="true">
              <path ref={outlineRef} />
            </svg>
            <div className="pd-bubble-body">
              <RuntimeGlyph runtime={detail.app.runtime} size={28} />
              <div>
                <p className="pd-bubble-title">{RUNTIMES[detail.app.runtime].label(strings)}</p>
                <p className="pd-bubble-text">{t(RUNTIMES[detail.app.runtime].detail)}</p>
                {detail.app.runtimeNotes?.map((note) => (
                  <p className="pd-note" key={note}>
                    {note}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
