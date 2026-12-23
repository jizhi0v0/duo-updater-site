import type { MenuItem } from "@duoupdater/glass/overlays";
import type { DemoApp, Translate } from "@/lib/demo";
import { modes } from "./settings/preferences";
import type { AppList } from "./useAppList";
import { ignored, running, skipped } from "./useDemoInstalls";

export type ExampleOpener = (app: DemoApp, action: "Open" | "Open in App Store" | "Open page") => void;
export type Destination = { tab: "Apps" | "Restore" | "CLI"; id: string };

export function appActions(app: DemoApp, list: AppList, t: Translate,
  show: (target: Destination) => void, open: ExampleOpener,
): MenuItem[] {
  const { prefs, change, round } = list;
  const id = app.bundleID;
  const state = list.stateOf(app);
  const unavailable = !!round || running(state) || state.kind === "failed" && state.retrying;
  const skip = skipped(prefs, app);
  const hide = ignored(prefs, app);
  const actions: MenuItem[] = [
    { label: t("Open"), action: () => open(app, "Open") },
    { label: t("Changelog"), action: () => show({ tab: "Apps", id }) },
    { label: t("Check Again"), action: () => list.retry(app), disabled: unavailable },
  ];
  const failure = state.kind === "interrupted" && prefs.offerReports &&
    list.events.find(event => event.id === id && event.status === "Failed");
  if (failure) actions.push({ label: t("Report this problem…"), action: () => list.report(failure) });
  if (app.hasUpdate && state.kind !== "failed") actions.push({
    label: t(skip ? "Don’t skip %@" : "Skip %@", undefined, app.latest),
    disabled: unavailable, dividerBefore: true,
    action: () => change(({ skipped }) => ({ skipped: skip
      ? skipped.filter(entry => entry.id !== id)
      : [...skipped, { id, label: app.name, version: app.latest }],
    })),
  });
  if (app.source !== "App Store") actions.push({
    label: t("Automatic Updates"), dividerBefore: actions.length === 3,
    items: modes.map(mode => ({
      label: t(mode), checked: (prefs.modes[id] ?? modes[0]) === mode,
      action: () => change(previous => ({ modes: { ...previous.modes, [id]: mode } })),
    })),
  });
  actions.push({
    label: t(prefs.starred.includes(id) ? "Unstar %@" : "Star %@", undefined, app.name),
    action: () => list.star(id),
  }, {
    label: t(hide ? "Stop ignoring %@" : "Ignore %@", undefined, app.name),
    disabled: unavailable,
    action: () => change(({ ignored }) => ({ ignored: hide
      ? ignored.filter(entry => entry.id !== id) : [...ignored, { id, label: app.name }],
    })),
  });
  const copy = prefs.backups.find(item => item.id === id && item.version !== app.installed);
  if (copy) actions.push({
    label: t("Restore %@", undefined, copy.version), dividerBefore: true, disabled: unavailable,
    action: () => show({ tab: "Restore", id }),
  });
  if (app.source === "App Store") actions.push({
    label: t("Open in App Store"), dividerBefore: true, action: () => open(app, "Open in App Store"),
  });
  return actions;
}
