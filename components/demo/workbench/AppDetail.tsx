import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, CircleX, Columns2, Copy, List, Star, Undo2 } from "lucide-react";
import { DetailPane, Progress } from "@duoupdater/glass/collections";
import { SegmentedControl } from "@duoupdater/glass/forms";
import { Alert, Popover } from "@duoupdater/glass/overlays";
import type { DemoApp, Translate } from "@/lib/demo";
import { RUNTIMES, RuntimeGlyph } from "../RuntimeMark";
import { Spinner } from "../PopoverGlyph";
import { canCancel, ignored, running, skipped, useDownloadFraction, type RowState } from "../useDemoInstalls";
import { useDemoTimers } from "../useDemoTimers";
import type { Backup } from "../settings/preferences";
import type { Destination } from "../appActions";
import type { AppList } from "../useAppList";

type Props = { app: DemoApp; list: AppList; t: Translate };

function DownloadMeter({ state, name }: { state: Extract<RowState, { kind: "downloading" }>; name?: string }) {
  const fraction = useDownloadFraction(state);
  return name ? <Progress label={name} value={fraction} />
    : <span className="wb-fraction">{Math.floor(fraction * 100)}%</span>;
}

export function AppVersion({ app, list, t }: Props) {
  const state = list.stateOf(app);
  if (ignored(list.prefs, app)) return t("Ignored (row status)");
  if (skipped(list.prefs, app)) return t("Skipped (row status)") + " " + app.latest;
  if (state.kind === "failed") return t(state.retrying ? "Checking…" : "Failed");
  if (state.kind === "interrupted") return <span className="wb-error">{t("Last update failed")}</span>;
  if (state.kind === "stage") return t(state.stage);
  if (state.kind === "downloading") return <DownloadMeter state={state} name={app.name} />;
  if (state.kind === "updated") return t("Updated") + " · " + app.installed;
  if (!app.hasUpdate) return app.installed;
  return <span className="wb-offer">{app.installed} → {app.latest}</span>;
}

function AppUpdate({ app, list, t }: Props) {
  const state = list.stateOf(app);
  if (ignored(list.prefs, app) || skipped(list.prefs, app)) return null;
  if (state.kind === "failed") {
    return state.retrying ? <Spinner /> :
      <button type="button" className="dg-button" disabled={state.disabled} onClick={() => list.retry(app)}>{t("Retry")}</button>;
  }
  if (running(state)) {
    const label = t(canCancel(state) ? "Cancel update" : "Installing — can’t cancel now");
    return <>
      {state.kind === "downloading" ? <DownloadMeter state={state} /> : <Spinner />}
      <button type="button" className="wb-icon" aria-label={label} title={label} disabled={!canCancel(state)}
        onClick={event => { if (event.detail <= 1) list.cancel(app); }}><CircleX size={16} /></button>
    </>;
  }
  if (!app.hasUpdate) return <Check size={16} aria-label={t("Up to date")} />;
  return <button type="button" className="dg-button" data-primary="" disabled={!!list.round}
    onClick={event => { if (event.detail <= 1) list.install([app]); }}>
    {state.kind === "interrupted" ? t("Retry") : t("Update %@", undefined, app.latest)}
  </button>;
}

function Note({ name, version, current, index, t }: {
  name: string; version: string; current: boolean; index: number; t: Translate;
}) {
  const [status, set] = useState<"Copied" | "demo.copy">();
  const timers = useDemoTimers();
  const text = useRef<HTMLDivElement>(null);
  const copyLabel = t("Copy the %@ release notes", undefined, version);
  async function copy() {
    const node = text.current!;
    try {
      await navigator.clipboard.writeText(name + " " + version + "\n" + node.innerText);
      if (!node.isConnected) return;
      set("Copied");
    } catch {
      if (!node.isConnected) return;
      set("demo.copy");
      window.getSelection()?.selectAllChildren(node);
    }
    timers.cancel("copy");
    timers.start("copy", 2000, () => set(undefined));
  }
  return <article className="wb-note">
    <div>
      <strong>{version}</strong>
      {current && <small>{t("Installed")}</small>}
      <button type="button" className="wb-icon" onClick={copy} aria-label={copyLabel} title={copyLabel}>
        {status === "Copied" ? <Check size={14} /> : <Copy size={14} />}
      </button>
    </div>
    <span role="status">{status && t(status)}</span>
    <div ref={text}>
      <p>{t("demo.notes")}</p>
      <ul>
        <li>{t(index === 0 ? "demo.search" : index === 1 ? "demo.size" : "demo.keyboard")}</li>
        {index === 0 && <li>{t("demo.keyboard")}</li>}
      </ul>
    </div>
  </article>;
}

function Notes({ versions, header, app, t, continuous, setContinuous }: {
  versions: string[]; header: ReactNode; app: DemoApp; t: Translate;
  continuous: boolean; setContinuous: (value: boolean) => void;
}) {
  const [choice, choose] = useState(versions[0]);
  const selected = versions.includes(choice) ? choice : versions[0];
  const toolbar = <div className="wb-layout" role="group" aria-label={t("Layout")}
    title={t("Switch between side-by-side and long-scroll layouts")}>
    {[false, true].map(scroll => <button type="button" key={String(scroll)} aria-pressed={continuous === scroll}
      aria-label={t(scroll ? "demo.scroll" : "demo.columns")} onClick={() => setContinuous(scroll)}>
      {scroll ? <List size={14} /> : <Columns2 size={14} />}
    </button>)}
  </div>;
  const navigation = !continuous && versions.map(version =>
    <button type="button" className="wb-version" key={version} aria-current={version === selected}
      onClick={e => {
        choose(version);
        const body = e.currentTarget.closest(".dg-detail")?.querySelector(".dg-detail-content");
        if (body) body.scrollTop = 0;
      }}>
      {version}
      {app.installed === version && <small>{t("Installed")}</small>}
    </button>);
  return <DetailPane label={t("Release Notes")} header={header} toolbar={toolbar} navigation={navigation}>
    {versions.map((version, index) => (continuous || selected === version) &&
      <Note key={version} index={index} version={version} name={app.name} current={app.installed === version} t={t} />)}
  </DetailPane>;
}

function Diff({ app, copy, list, t, header }: Props & { copy: Backup; header: ReactNode }) {
  const [confirm, ask] = useState<Backup>();
  const state = list.stateOf(app);
  const disabled = !!list.round || running(state) || state.kind === "failed" && state.retrying;
  const restore = t("Restore %@", undefined, copy.version);
  return <DetailPane label={t("Bundle Diff")} header={header}>
    <div className="wb-diff">
      <h3>{t("Bundle Diff")}</h3>
      <dl>
        <dt>{t("Installed")}</dt><dd>{app.installed}</dd>
        <dt>{t("Backups")}</dt><dd>{copy.version} · {copy.mb} MB</dd>
        <dt>{t("Backup disk")}</dt><dd>{t(copy.external ? "On the backup disk" : "Backups on this Mac")}</dd>
      </dl>
      <button type="button" className="dg-button" data-primary="" disabled={disabled} onClick={e => {
        e.currentTarget.focus({ preventScroll: true });
        ask(copy);
      }}><Undo2 size={13} /> {restore}</button>
      <p>{t("demo.notice")}</p>
    </div>
    <Alert open={confirm === copy} onCancel={() => ask(undefined)} onAfterClose={() => ask(undefined)}
      title={app.name + " · " + t("Restore %@", undefined, (confirm ?? copy).version)} message={t("demo.restore")}>
      <button type="button" className="dg-button" disabled={disabled || confirm !== copy} onClick={() => {
        if (confirm) list.restore(confirm);
        ask(undefined);
      }}>{t("Restore")}</button>
      <button type="button" data-initial-focus="" className="dg-button" onClick={() => ask(undefined)}>{t("Cancel")}</button>
    </Alert>
  </DetailPane>;
}

export function AppDetail({ app, list, t, original, restoring, request, openExample, continuous, setContinuous }: Props & {
  original: DemoApp;
  restoring: boolean;
  request?: Destination;
  openExample: (app: DemoApp) => void;
  continuous: boolean;
  setContinuous: (value: boolean) => void;
}) {
  const [lens, setLens] = useState<"diff" | "notes">(restoring ? "diff" : "notes");
  useLayoutEffect(() => {
    if (request?.id === app.bundleID) setLens(restoring ? "diff" : "notes");
  }, [request, app.bundleID, restoring]);
  const copy = list.prefs.backups.find(item => item.id === app.bundleID && item.version !== app.installed);
  const star = list.prefs.starred.includes(app.bundleID);
  const runtime = RUNTIMES[app.runtime];
  const label = runtime.label({ Native: t("Native") });
  const source = app.source === "Vendor" ? t("via the developer’s site") :
    app.source === "Electron" ? t("via the app’s update feed") : t("via %@", undefined, t(app.source));
  const versions = [...new Set([app.latest, app.installed, original.installed, ...(copy ? [copy.version] : [])])];
  const header = <>
    <div className="wb-header">
      <img src={app.icon} width={44} height={44} alt="" />
      <div className="wb-summary">
        <div>
          <strong title={app.name}>{app.name}</strong>
          {list.prefs.appRuntimeTags && <Popover className="wb-icon" label={label} trigger={<RuntimeGlyph runtime={app.runtime} size={14} />}>
            <strong>{label}</strong><p>{t(runtime.detail)}</p>
            {app.runtimeNotes?.map(note => <p key={note}>{note}</p>)}
          </Popover>}
          <button type="button" className="wb-icon" aria-pressed={star}
            aria-label={t(star ? "Unstar App" : "Star App")} title={t(star ? "Unstar App" : "Star App")}
            onClick={() => list.star(app.bundleID)}><Star size={14} fill={star ? "currentColor" : "none"} /></button>
        </div>
        <div className="wb-caption"><AppVersion app={app} list={list} t={t} /> · {source}</div>
      </div>
      <div className="wb-actions">
        <AppUpdate app={app} list={list} t={t} />
        <button type="button" className="wb-link" onClick={() => openExample(app)}>
          <ArrowUpRight size={13} />{t("Open page")}
        </button>
      </div>
    </div>
    {copy && <SegmentedControl label={app.name} value={lens} onChange={setLens}
      options={[{ value: "notes", label: t("Release Notes") }, { value: "diff", label: t("Bundle Diff") }]} />}
  </>;
  return copy && lens === "diff"
    ? <Diff header={header} app={app} copy={copy} list={list} t={t} />
    : <Notes header={header} versions={versions} app={app} t={t} continuous={continuous} setContinuous={setContinuous} />;
}
