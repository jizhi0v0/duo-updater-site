import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { DemoApp } from "@/lib/demo";
import { defaults, type Backup, type PreferenceChange, type Preferences } from "./settings/preferences";

type InstallStage = "Queued" | "Checking" | "Verifying" | "Extracting" | "Installing";
type Status =
  | { kind: "pending" | "updated" | "current" | "interrupted" }
  | { kind: "failed"; retrying: boolean; disabled: boolean }
  | { kind: "stage"; stage: InstallStage };
type Download = { kind: "downloading"; start: number; duration: number; limit: number };
export type RowState = Status | (Download & { clock: ReturnType<typeof downloadClock> });

// One time source for the menu, the source list and the detail pane.
// Only the few visible progress indicators subscribe to fractional ticks.
function downloadClock() {
  let now = 0;
  const listeners = new Set<() => void>();
  return {
    read: () => now,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    tick(time: number) {
      now = time;
      for (const listener of listeners) listener();
    },
  };
}

export function useDownloadFraction({ clock, start, duration, limit }: Extract<RowState, Download>) {
  const now = useSyncExternalStore(clock.subscribe, clock.read, clock.read);
  return Math.max(0, Math.min(limit, (now - start) / duration));
}

type Job = {
  id: string;
  batch: boolean;
  automatic: boolean;
  download: number;
  start: number | null;
  from: string;
  to: string;
  interrupt: boolean;
};
export type Transfer = {
  id: string;
  version: string;
  status: "Updated" | "Failed" | "Cancelled" | "Restore";
  mb: number;
  at: number;
  automatic: boolean;
};

type Session = {
  jobs: Job[];
  now: number;
  prefs: Preferences;
  versions: Record<string, string>;
  events: Transfer[];
};

const CONCURRENT_INSTALLS = 3;

export function ignored(prefs: Preferences, app: DemoApp) {
  return prefs.ignored.some(rule => rule.id === app.bundleID);
}

export function skipped(prefs: Preferences, app: DemoApp) {
  return prefs.skipped.some(rule => rule.id === app.bundleID && rule.version === app.latest);
}

// Stable local timings let the same demo be replayed without network requests.
function jobFor(app: DemoApp, batch: boolean, events: Transfer[], automatic: boolean): Job {
  const id = app.bundleID;
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const interrupt = app.example === "interrupt" && !events.some(event => event.id === id && event.status === "Failed");
  return { id, batch, automatic, download: 1300 + (hash % 1300), start: null, from: app.installed, to: app.latest, interrupt };
}

function progress(job: Job, now: number): Status | Download {
  if (job.start === null) return { kind: "stage", stage: "Queued" };
  const elapsed = now - job.start;
  if (elapsed < 300) return { kind: "stage", stage: "Checking" };
  const downloaded = elapsed - 300;
  if (job.interrupt && downloaded >= job.download * .62) return { kind: "interrupted" };
  if (downloaded < job.download) return {
    kind: "downloading", start: job.start + 300, duration: job.download, limit: job.interrupt ? .62 : 1,
  };
  const sinceDownload = downloaded - job.download;
  if (sinceDownload < 550) return { kind: "stage", stage: "Verifying" };
  if (sinceDownload < 950) return { kind: "stage", stage: "Extracting" };
  if (sinceDownload < 1550) return { kind: "stage", stage: "Installing" };
  return { kind: sinceDownload < 3550 ? "updated" : "current" };
}

export function running(state: Status | Download) {
  return state.kind === "stage" || state.kind === "downloading";
}

export function canCancel(state: Status | Download) {
  return state.kind === "downloading" || (state.kind === "stage" && state.stage !== "Installing");
}

function record(job: Job, now: number, status: Transfer["status"]): Transfer {
  const fraction = job.start === null ? 0 : Math.max(0, Math.min(1, (now - job.start - 300) / job.download));
  return {
    id: job.id, version: job.to, status, automatic: job.automatic, at: performance.timeOrigin + now,
    mb: Math.round(job.download / 16 * (job.interrupt ? Math.min(.62, fraction) : fraction)),
  };
}

function allowed(prefs: Preferences, id: string) {
  return prefs.automaticUpdates && prefs.checkFrequency !== "manual" && prefs.modes[id] !== "Never" &&
    !prefs.ignored.some(rule => rule.id === id);
}

// Commit each crossing once, even when a hidden tab jumps over the entire
// "Updated" phase. The version, its backup and the history are one write.
function advance(session: Session, now: number): Session {
  let { prefs, versions, events } = session;
  let slots = CONCURRENT_INSTALLS;
  const jobs: Job[] = [];
  for (const job of session.jobs) {
    const state = progress(job, now);
    if (running(state)) {
      // A change during the pass can pause work still waiting for a slot.
      if (job.automatic && job.start === null && (!allowed(prefs, job.id) ||
        prefs.skipped.some(rule => rule.id === job.id && rule.version === job.to))) {
        events = [record(job, now, "Cancelled"), ...events];
        continue;
      }
      if (slots-- > 0 && job.start === null) {
        jobs.push({ ...job, start: now });
        continue;
      }
    } else if (running(progress(job, session.now))) {
      if (state.kind === "interrupted") {
        events = [record(job, now, "Failed"), ...events];
      } else {
        events = [record(job, now, "Updated"), ...events];
        versions = { ...versions, [job.id]: job.to };
        if (prefs.keepBackups) {
          const backup = { id: job.id, version: job.from, mb: Math.round(job.download / 8), external: prefs.external };
          prefs = { ...prefs, backups: [backup, ...prefs.backups.filter(item => item.id !== job.id)] };
        }
      }
    }
    jobs.push(job);
  }
  return { ...session, now, jobs, prefs, versions, events };
}

export function useDemoInstalls(catalog: DemoApp[]) {
  const [clock] = useState(downloadClock);
  const [{ jobs, now, prefs, versions, events }, setSession] = useState<Session>({
    jobs: [], now: 0, prefs: defaults, versions: {}, events: [],
  });
  const change = useCallback((patch: PreferenceChange) => {
    setSession(session => ({ ...session, prefs: {
      ...session.prefs, ...(typeof patch === "function" ? patch(session.prefs) : patch),
    } }));
  }, []);
  const apps = useMemo(() => catalog.map(app => {
    const installed = versions[app.bundleID];
    return installed ? { ...app, installed, hasUpdate: installed !== app.latest } : app;
  }), [catalog, versions]);
  const states = new Map(jobs.map(job => [job.id, progress(job, now)]));
  const stateOf = (app: DemoApp): RowState => {
    const state = states.get(app.bundleID);
    return state?.kind === "downloading" ? { ...state, clock } : state ?? { kind: "pending" };
  };
  const active = jobs.filter(job => running(states.get(job.id)!));
  const batch = active.filter(job => job.batch);
  const ticking = active.length > 0 || jobs.some(job => states.get(job.id)!.kind === "updated");

  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => {
      const time = performance.now();
      clock.tick(time);
      setSession(previous => {
        // The queue can be large. During a fixed stage the two windows
        // have nothing to repaint until the next boundary.
        const changed = previous.jobs.some(job => {
          if (job.start === null) return false;
          const before = progress(job, previous.now);
          const after = progress(job, time);
          return before.kind !== after.kind ||
            before.kind === "stage" && after.kind === "stage" && before.stage !== after.stage;
        });
        return changed ? advance(previous, time) : previous;
      });
    }, 80);
    return () => clearInterval(timer);
  }, [ticking, clock]);

  function install(apps: DemoApp[], batch = false, automatic = false) {
    const time = performance.now();
    setSession(previous => {
      const next = advance(previous, time);
      const queue = [...next.jobs];
      for (const app of apps) {
        if (automatic && (app.source === "App Store" || !allowed(next.prefs, app.bundleID))) continue;
        if (!app.hasUpdate || ignored(next.prefs, app) || skipped(next.prefs, app)) continue;
        const index = queue.findIndex(job => job.id === app.bundleID);
        if (index >= 0) {
          if (progress(queue[index], time).kind !== "interrupted") continue;
          queue.splice(index, 1);
        }
        queue.push(jobFor(app, batch, next.events, automatic));
      }
      return advance({ ...next, jobs: queue }, time);
    });
  }

  function cancel(app?: DemoApp, automaticOnly = false) {
    const time = performance.now();
    setSession(previous => {
      const next = advance(previous, time);
      let events = next.events;
      const jobs = next.jobs.filter(job => {
        const target = automaticOnly ? job.automatic : app ? job.id === app.bundleID : job.batch;
        if (!target || !canCancel(progress(job, time))) return true;
        events = [record(job, time, "Cancelled"), ...events];
        return false;
      });
      return advance({ ...next, jobs, events }, time);
    });
  }

  function restore(copy: Backup) {
    const time = performance.now();
    setSession(previous => {
      const next = advance(previous, time);
      const id = copy.id;
      if (!next.prefs.backups.includes(copy) ||
          next.jobs.some(job => job.id === id && running(progress(job, time)))) return next;
      return {
        ...next,
        jobs: next.jobs.filter(job => job.id !== id),
        versions: { ...next.versions, [id]: copy.version },
        prefs: { ...next.prefs, backups: next.prefs.backups.filter(item => item !== copy) },
        events: [{ id, version: copy.version, status: "Restore", mb: 0, automatic: false, at: performance.timeOrigin + time }, ...next.events],
      };
    });
  }

  return {
    apps, stateOf, install, cancel, restore, prefs, change, events,
    automatic: active.some(job => job.automatic),
    stopAutomatic: () => cancel(undefined, true),
    installing: active.map(job => job.id),
    busy: active.length > 0,
    inBatch: batch.length > 0,
    canCancelBatch: batch.some(job => canCancel(states.get(job.id)!)),
  };
}
