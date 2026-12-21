"use client";

import {
  Coffee,
  RefreshCw,
  Check,
} from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import dynamic from "next/dynamic";
import { fold, matcher } from "./matcher";
import { defaults } from "./settings/preferences";
import type { AppString, AppStrings, DemoApp, DemoData } from "@/lib/demo";

import { shapeCallout } from "@duoupdater/glass/callout";
import { GlassHighlights } from "@duoupdater/glass/react";
import { WallpaperRefraction, type RefractionBounds } from "@duoupdater/glass/refraction";
import { ActionButton } from "./ActionButton";
import { AppRow } from "./AppRow";
import { CheckFailures } from "./CheckFailures";
import { ToolGroups, ToolRow, useToolGroups } from "./ToolGroups";
import { PopoverGlyph, Spinner } from "./PopoverGlyph";
import { RUNTIMES, RuntimeGlyph } from "./RuntimeMark";
import { SortMenu, type ListOrder } from "./SortMenu";
import { useDemoInstalls } from "./useDemoInstalls";
import { useDemoTimers } from "./useDemoTimers";

import "@duoupdater/glass/material.css";
import "./demo.css";

// The menu bar and popover follow App/Sources/MenuContentView.swift. Each
// visit starts with a fresh copy of the demo state and local install queue.

const SettingsWindow = dynamic(() => import("./settings/SettingsWindow"), { ssr: false });

type ToolState = "pending" | "running" | "done";

const REFRESH_MS = 1400;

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

// UpdateSourceGroup order and AppSortMenu display names. Search is ungrouped.
const SOURCES = new Map([
  ["Sparkle", "Sparkle"],
  ["GitHub", "GitHub Releases"],
  ["Electron", "App Update Feed"],
  ["MyGo", "App Update Feed"],
  ["Vendor", "Developer’s Site"],
  ["Homebrew", "Homebrew"],
  ["App Store", "App Store"],
  ["Setapp", "Setapp"],
  ["TestFlight", "TestFlight"],
  ["Toolbox", "JetBrains Toolbox"],
  ["Xcode Releases", "Xcode Releases"],
]);

// SearchMatch keeps the existing order within each tier. Only dotted queries
// search bundle identifiers, and a name match always wins over an ID match.
function searchApps(apps: DemoApp[], query: string, locale: string) {
  const prefix: DemoApp[] = [];
  const substring: DemoApp[] = [];
  const identifiers: DemoApp[] = [];
  const matches = matcher(query, locale);
  const searchIDs = fold(query).includes(".");
  for (const app of apps) {
    if (matches(app.name, "startsWith")) prefix.push(app);
    else if (matches(app.name)) substring.push(app);
    else if (searchIDs && matches(app.bundleID)) identifiers.push(app);
  }
  return { apps: [...prefix, ...substring, ...identifiers], byID: new Set(identifiers) };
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
}: {
  data: DemoData;
  strings: AppStrings;
  languageTag: string;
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

  const { stateOf, install, cancel, busy, inBatch, canCancelBatch } = useDemoInstalls();
  const { ref: desktopRef, phase } = useDesktopBoot();
  // If the client bundle fails, the server-rendered demo is a static preview.
  const preview = phase === "pending";
  const [expanded, setExpanded] = useState(true);
  const [settings, setSettings] = useState<"open" | "closed" | "minimized">();
  const [active, setActive] = useState(false);
  const [prefs, setPrefs] = useState(defaults);
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [order, setOrder] = useState<ListOrder>({ sort: "name", group: "source" });
  const [menuBounds, setMenuBounds] = useState<RefractionBounds | null>(null);
  const [round, setRound] = useState<"all" | "failed" | null>(null);
  const refreshing = round === "all";
  const [failedIDs, setFailedIDs] = useState(() => new Set(data.apps.filter((app) => app.checkError).map((app) => app.bundleID)));
  const [retrying, setRetrying] = useState<DemoApp[]>([]);
  const brewUpdates = data.homebrewUpdates ?? 0;
  const [brew, setBrew] = useState<ToolState>(brewUpdates > 0 ? "pending" : "done");
  const tools = useToolGroups(data.toolGroups);
  const [detail, setDetail] = useState<{ app: DemoApp; target: HTMLElement } | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const detailId = useId();
  const bubbleRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<SVGPathElement>(null);
  const timers = useDemoTimers();

  useEffect(() => {
    const time = Date.now();
    setLastCheck((previous) => previous ?? time);
  }, []);

  const hasUpdate = (app: DemoApp) => app.hasUpdate && !failedIDs.has(app.bundleID);
  const waiting = data.apps.filter((app) => hasUpdate(app) && stateOf(app).kind === "pending");
  const outstanding = data.apps.filter((app) => {
    const { kind } = stateOf(app);
    return hasUpdate(app) && kind !== "updated" && kind !== "current";
  });

  const runBrew = () => {
    setBrew("running");
    timers.start("brew", 2400, () => setBrew("done"));
  };

  // Both whole-list checks occupy the header. Only a full rescan hides
  // the failure banner and advances the last-check time.
  const canCheck = !round && !busy && !retrying.length;
  const check = (scope: "all" | "failed") => {
    if (!canCheck) return;
    if (scope === "all") setDetail(null);
    setRound(scope);
    timers.start("check", REFRESH_MS, (end) => {
      if (scope === "all") setLastCheck(end);
      setFailedIDs(new Set());
      setRound(null);
    });
  };

  const ordered = useMemo(() => [...data.apps].sort((a, b) => {
    // RowOrder uses the vendor date when known and name order for ties and undated rows.
    if (order.sort === "recent" && a.releaseDate !== b.releaseDate) {
      return (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");
    }
    return a.name.localeCompare(b.name, languageTag, { sensitivity: "base" });
  }), [data.apps, languageTag, order.sort]);
  const failed = ordered.filter((app) => failedIDs.has(app.bundleID));
  // An individual retry claims only its row, like AppListModel.retry(_:).
  const retry = (app: DemoApp) => {
    if (round || retrying.includes(app)) return;
    setRetrying((rows) => [...rows, app]);
    timers.start(`retry:${app.bundleID}`, REFRESH_MS, () => {
      setFailedIDs((prev) => {
        const next = new Set(prev);
        next.delete(app.bundleID);
        return next;
      });
      setRetrying((rows) => rows.filter((row) => row !== app));
    });
  };
  const needsRow = (app: DemoApp) => hasUpdate(app) && stateOf(app).kind !== "current";
  const pending = ordered.filter(needsRow);
  const searching = query.trim().length > 0;
  const all = searching || showAll ? [...pending, ...ordered.filter((app) => !needsRow(app))] : pending;
  const { apps: visible, byID } = searching
    ? searchApps(all, query.trim(), languageTag)
    : { apps: all, byID: null };

  const grouped = !searching && order.group === "source";
  const headings = grouped ? ["", ...new Set(SOURCES.values()), "Other"] : [""];
  const groups = new Map(headings.map((heading) => [heading, [] as DemoApp[]]));
  for (const app of visible) {
    const heading = grouped && !failedIDs.has(app.bundleID) ? (SOURCES.get(app.source) ?? "Other") : "";
    groups.get(heading)?.push(app);
  }

  const statusBase = refreshing
    ? t("Checking %lld apps…", data.apps.length)
    : outstanding.length > 0
      ? t("%lld updates available", outstanding.length)
      : failed.length
        ? t("%lld of %lld apps not checked", failed.length).replace("{n}", String(data.apps.length))
        : t("%lld apps · up to date", data.apps.length);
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
    outstanding.length + (brew !== "done" ? brewUpdates : 0) + tools.count;
  const searchValue = tools.open ? tools.query : query;
  const setSearch = tools.open ? tools.setQuery : setQuery;
  const placeholder = t(tools.open ? "Search tools" : "Search apps");
  const collapse = () => {
    setDetail(null);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) tools.close();
    setExpanded(false);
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
      ref={desktopRef}
      role={preview ? "img" : undefined}
      aria-label={preview ? `DuoUpdater · ${statusBase}` : undefined}
      inert={phase === "loading"}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          collapse();
          setActive(false);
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
      {settings && (
        <SettingsWindow
          t={t}
          locale={languageTag}
          state={settings}
          active={active}
          prefs={prefs}
          brewInstalled={data.homebrewUpdates !== null}
          change={patch => setPrefs(previous => ({ ...previous, ...patch }))}
          activate={() => {
            if (expanded) collapse();
            setActive(true);
            setSettings("open");
          }}
          dismiss={setSettings}
          toggleRef={toggleRef}
        />
      )}
      <WallpaperRefraction target={panelRef} />
      {expanded && menuBounds && <WallpaperRefraction target={menuBounds} band={12} />}
      <div className="pd-menubar" inert={preview}>
        <span className="pd-menubar-apple" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="13" height="13">
            <path d={RUNTIMES.native.path} />
          </svg>
        </span>
        <span className="pd-menubar-spacer" />
        <button
          type="button"
          className="pd-menubar-item"
          ref={toggleRef}
          aria-label={prefs.hideDockIcon ? `DuoUpdater · ${badge}` : "DuoUpdater"}
          aria-expanded={expanded}
          onClick={() => {
            if (expanded) collapse();
            else { setExpanded(true); setActive(false); }
          }}
        >
          {round && prefs.animateMenuBarIcon ? <Spinner /> : prefs.hideDockIcon && badge > 0 ? <MenuBadge count={badge} /> : <RefreshCw size={14} strokeWidth={2} />}
        </button>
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
                <span className="pd-self" title={t("What's New — DuoUpdater's own release notes")}>
                  <span>v{data.selfVersion}</span>
                  <PopoverGlyph name="sparkle" size={11} />
                </span>
              </div>
              <div className="pd-header-tools">
                <ActionButton
                  className="pd-icon-button"
                  onClick={() => check("all")}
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
                  onClick={() => {
                    collapse();
                    setSettings("open");
                    setActive(true);
                    const desktop = desktopRef.current!;
                    const bounds = desktop.getBoundingClientRect();
                    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
                      desktop.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
                    }
                    if (settings === "open") {
                      desktop.querySelector<HTMLElement>(".dg-sidebar:not([inert]) input, .dg-sidebar-toggle")?.focus({ preventScroll: true });
                    }
                  }}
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
                              runtimeTags={prefs.appRuntimeTags}
                              state={failedIDs.has(app.bundleID)
                                ? { kind: "failed", retrying: retrying.includes(app), disabled: !!round }
                                : stateOf(app)}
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
            {brewUpdates > 0 && (
              <ToolRow
                icon={<Coffee size={15} strokeWidth={1.6} />}
                title="Homebrew"
                state={brew}
                pending={t("%lld updates", brewUpdates)}
                running={t("Running brew upgrade…")}
                t={t}
                onUpdate={runBrew}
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
              <span className="pd-icon-static" title={t("Release Log — when the apps you track shipped each version")}>
                <PopoverGlyph name="releases" size={13} />
              </span>
              <span
                className="pd-icon-static"
                title={t("Network — what keeping these apps updated has cost, and every request behind it")}
              >
                <PopoverGlyph name="network" size={13} />
              </span>
              <span className="pd-icon-static" title={t("Open Window — release notes and settings")}>
                <PopoverGlyph name="window" size={13} />
              </span>
              <span className="pd-icon-static" title={t("Quit")}>
                <PopoverGlyph name="power" size={13} />
              </span>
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
