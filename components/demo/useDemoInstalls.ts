import { useEffect, useState } from "react";

import type { DemoApp } from "@/lib/demo";

type InstallStage = "Queued" | "Checking" | "Verifying" | "Extracting" | "Installing";
export type RowState =
  | { kind: "pending" | "updated" | "current" }
  | { kind: "failed"; retrying: boolean; disabled: boolean }
  | { kind: "stage"; stage: InstallStage }
  | { kind: "downloading"; fraction: number };

type Job = { id: string; batch: boolean; download: number; start: number | null };

const CONCURRENT_INSTALLS = 3;

// Stable local timings let the same demo be replayed without network requests.
function jobFor(app: DemoApp, batch: boolean): Job {
  let hash = 0;
  for (const char of app.bundleID) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return { id: app.bundleID, batch, download: 1300 + (hash % 1300), start: null };
}

function progress(job: Job, now: number): RowState {
  if (job.start === null) return { kind: "stage", stage: "Queued" };
  const elapsed = now - job.start;
  if (elapsed < 300) return { kind: "stage", stage: "Checking" };
  const downloaded = elapsed - 300;
  if (downloaded < job.download) return { kind: "downloading", fraction: downloaded / job.download };
  const sinceDownload = downloaded - job.download;
  if (sinceDownload < 550) return { kind: "stage", stage: "Verifying" };
  if (sinceDownload < 950) return { kind: "stage", stage: "Extracting" };
  if (sinceDownload < 1550) return { kind: "stage", stage: "Installing" };
  return { kind: sinceDownload < 3550 ? "updated" : "current" };
}

function running(state: RowState) {
  return state.kind === "stage" || state.kind === "downloading";
}

export function canCancel(state: RowState) {
  return state.kind === "downloading" || (state.kind === "stage" && state.stage !== "Installing");
}

// Start the next waiting job as soon as an active slot is freed. A cancelled
// job leaves the list entirely, so a retry cannot inherit a pending timer.
function advance(jobs: Job[], now: number) {
  let slots = CONCURRENT_INSTALLS;
  return {
    now,
    jobs: jobs.map((job) => {
      if (!running(progress(job, now))) return job;
      if (slots > 0) {
        slots -= 1;
        if (job.start === null) return { ...job, start: now };
      }
      return job;
    }),
  };
}

export function useDemoInstalls() {
  const [{ jobs, now }, setQueue] = useState<{ jobs: Job[]; now: number }>({ jobs: [], now: 0 });
  const states = new Map(jobs.map((job) => [job.id, progress(job, now)]));
  const stateOf = (app: DemoApp): RowState => states.get(app.bundleID) ?? { kind: "pending" };
  const active = jobs.filter((job) => running(states.get(job.id)!));
  const batch = active.filter((job) => job.batch);
  const ticking = jobs.some((job) => states.get(job.id)!.kind !== "current");

  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => {
      const time = performance.now();
      setQueue((queue) => advance(queue.jobs, time));
    }, 60);
    return () => clearInterval(timer);
  }, [ticking]);

  const install = (apps: DemoApp[], batch = false) => {
    const time = performance.now();
    setQueue((queue) => {
      const existing = new Set(queue.jobs.map((job) => job.id));
      const newJobs = apps.filter((app) => !existing.has(app.bundleID)).map((app) => jobFor(app, batch));
      return advance([...queue.jobs, ...newJobs], time);
    });
  };

  const cancel = (app?: DemoApp) => {
    const time = performance.now();
    setQueue((queue) => {
      const keep = queue.jobs.filter((job) => {
        const selected = app ? job.id === app.bundleID : job.batch;
        return !selected || !canCancel(progress(job, time));
      });
      return advance(keep, time);
    });
  };

  return {
    stateOf,
    install,
    cancel,
    busy: active.length > 0,
    inBatch: batch.length > 0,
    canCancelBatch: batch.some((job) => canCancel(states.get(job.id)!)),
  };
}
