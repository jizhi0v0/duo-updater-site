import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { DemoApp } from "@/lib/demo";
import { fold, matcher } from "./matcher";
import type { ListOrder } from "./SortMenu";
import { ignored, running, skipped, useDemoInstalls, type RowState, type Transfer } from "./useDemoInstalls";
import { useRemoteChecks } from "./useRemoteChecks";
import { useDemoTimers } from "./useDemoTimers";

const REFRESH_MS = 1400;
const minutes = { manual: 0, five: 5, half: 30, hourly: 60, six: 360, daily: 1440 };
type Check = Pick<Transfer, "id" | "version" | "at"> & { requestID: string; status: "Failed" | "Revalidated"; mb: 0 };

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

export function useAppList(catalog: DemoApp[], languageTag: string, paused: boolean, report: (event: Transfer) => void) {
  const session = useDemoInstalls(catalog);
  const { apps, prefs, change, busy } = session;
  const [lastCheck, setLastCheck] = useState<number | null>(null);
  const [order, setOrder] = useState<ListOrder>({ sort: "name", group: "source" });
  const [round, setRound] = useState<"all" | "failed" | null>(null);
  const [failedIDs, setFailedIDs] = useState(() => new Set(catalog.filter(app => app.checkError).map(app => app.bundleID)));
  const [retrying, setRetrying] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [checks, setChecks] = useState<Check[]>([]);
  const requestNumber = useRef(0);
  const [discarded, discard] = useState(() => new WeakSet<Transfer>());
  const remote = useRemoteChecks(prefs.hosts, prefs.checkFrequency !== "manual");
  const timers = useDemoTimers();
  useEffect(() => {
    const time = Date.now();
    setLastCheck(previous => previous ?? time);
  }, []);

  const ordered = useMemo(() => [...apps].sort((a, b) => {
    // RowOrder uses the vendor date when known and name order for ties and undated rows.
    if (order.sort === "recent" && a.releaseDate !== b.releaseDate) {
      return (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");
    }
    return a.name.localeCompare(b.name, languageTag, { sensitivity: "base" });
  }), [apps, languageTag, order.sort]);
  const tracked = ordered.filter(app => !ignored(prefs, app));
  const failed = tracked.filter(app => failedIDs.has(app.bundleID));
  const outstanding = tracked.filter(app => app.hasUpdate && !failedIDs.has(app.bundleID) && !skipped(prefs, app));
  const waiting = outstanding.filter(app => !retrying.includes(app.bundleID) && !running(session.stateOf(app)));
  const canCheck = !round && !busy && !retrying.length;

  // Keep request history separate from the download ledger and failure
  // records. A new transfer can finish in the same millisecond as Discard.
  function clearRequests() {
    setChecks([]);
    discard(new WeakSet(session.events));
  }
  function record(rows: DemoApp[], errors: Set<string>, at: number) {
    const entries = rows.map((app): Check => ({
      requestID: "check-" + ++requestNumber.current,
      id: app.bundleID, version: app.latest, at, mb: 0,
      status: errors.has(app.bundleID) ? "Failed" : "Revalidated",
    }));
    setChecks(previous => [...entries, ...previous].slice(0, 1000));
  }

  // A scan can finish while a quit decision is pending. Keep its results,
  // but do not add new work to the jobs the user was asked to wait for.
  const installAfterCheck = useEffectEvent((eligible: DemoApp[]) => {
    if (!paused) session.install(eligible, true, true);
  });

  // A full rescan and Retry Failed occupy the header. Individual checks own
  // only their row, identified by bundle ID even if another install completes.
  function check(scope: "all" | "failed", scheduled = false) {
    if (!canCheck) return;
    setRound(scope);
    if (scheduled) remote.backgroundCheck();
    timers.start("check", REFRESH_MS, end => {
      if (scope === "all") {
        setLastCheck(end);
        setChecked(true);
      }
      const example = scope === "all" && !checked ? tracked.filter(app => app.example === "check") : [];
      const errors = new Set(example.map(app => app.bundleID));
      setFailedIDs(errors);
      record(scope === "all" ? tracked : failed, errors, end);
      setRound(null);
      if (scheduled) installAfterCheck(tracked.filter(app => !errors.has(app.bundleID)));
    });
  }

  // Only a scheduled pass can start automatic installs. The demo clock
  // runs while the application is open, even with every window closed.
  const scheduledCheck = useEffectEvent(() => {
    if (!paused && prefs.checkFrequency !== "manual") check("all", true);
  });
  useEffect(() => {
    const every = minutes[prefs.checkFrequency];
    if (paused || !every || !canCheck || lastCheck === null) return;
    const wait = Math.max(0, lastCheck + every * 60_000 - Date.now());
    const timer = window.setTimeout(() => scheduledCheck(), wait);
    return () => clearTimeout(timer);
  }, [paused, canCheck, lastCheck, prefs.checkFrequency]);

  function stopChecks() {
    remote.cancel();
    timers.cancel("check");
    for (const id of retrying) timers.cancel("retry:" + id);
    setRetrying([]);
    setRound(null);
  }

  function stateOf(app: DemoApp): RowState {
    const id = app.bundleID;
    const retry = retrying.includes(id);
    if (failedIDs.has(id) || retry) return { kind: "failed", retrying: retry, disabled: !!round };
    return session.stateOf(app);
  }

  function retry(app: DemoApp) {
    const id = app.bundleID;
    if (round || retrying.includes(id) || running(stateOf(app))) return;
    setRetrying(rows => [...rows, id]);
    timers.start("retry:" + id, REFRESH_MS, end => {
      record([app], new Set(), end);
      setFailedIDs(previous => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
      setRetrying(rows => rows.filter(row => row !== id));
    });
  }

  function sections(value: string, showAll: boolean) {
    const query = value.trim();
    const pending = new Set(outstanding);
    const needsRow = (app: DemoApp) => pending.has(app) || stateOf(app).kind === "updated";
    const included = query ? ordered : tracked;
    const all = included.filter(needsRow);
    if (query || showAll) all.push(...included.filter(app => !needsRow(app)));
    const { apps: visible, byID } = query
      ? searchApps(all, query, languageTag)
      : { apps: all, byID: null };
    const grouped = !query && order.group === "source";
    const headings = grouped ? ["", "Starred", ...new Set(SOURCES.values()), "Other"] : ["Starred", ""];
    const groups = new Map(headings.map(heading => [heading, [] as DemoApp[]]));
    for (const app of visible) {
      const heading = !query && prefs.starred.includes(app.bundleID) ? "Starred" :
        grouped && !failedIDs.has(app.bundleID) ? (SOURCES.get(app.source) ?? "Other") : "";
      groups.get(heading)!.push(app);
    }
    return { visible, byID, groups, searching: !!query };
  }

  function star(id: string) {
    change(({ starred }) => ({ starred: starred.includes(id) ? starred.filter(key => key !== id) : [...starred, id] }));
  }

  function install(rows: DemoApp[], batch = false) {
    if (!round) session.install(rows.filter(app => waiting.includes(app)), batch);
  }

  return {
    ...session, install, stateOf, order, setOrder, lastCheck, round, failedIDs, tracked,
    waiting, outstanding, failed, canCheck, check, retry, sections, star,
    checks, discarded, clearRequests, stopChecks, report, remote,
  };
}

export type AppList = ReturnType<typeof useAppList>;
