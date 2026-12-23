import { useRef, useState } from "react";
import { AppWindow, Check, CircleCheck } from "lucide-react";
import { Checkbox, FormGroup, FormRow } from "@duoupdater/glass/forms";
import { Alert, Sheet } from "@duoupdater/glass/overlays";
import { useDemoTimers } from "../useDemoTimers";
import type { PageProps, SessionProps } from "./Updater";

export function Ignored({ prefs, change, apps, t }: PageProps) {
  return <>{(["ignored", "skipped"] as const).map(group => {
    const ignored = group === "ignored";
    const id = ignored ? "ignoredApps" : "skippedVersions";
    const entries = prefs[group];
    return <FormGroup key={group} heading={t("field." + id)}>
      <div data-setting={id} className="pd-anchor">
        {!entries.length && <FormRow className="pd-caption">{t(ignored ? "ignored.empty" : "No skipped versions.")}</FormRow>}
        {entries.map(entry => {
          const app = apps.find(item => item.bundleID === entry.id);
          return <FormRow key={entry.id} data-setting={(ignored ? "ignore-" : "skip-") + entry.id} className="pd-line">
            {app ? <img src={app.icon} alt="" width={24} height={24} /> : <AppWindow size={24} />}
            <div>{entry.label}{entry.version && " " + entry.version}
              {!app && !entry.installed && <div className="pd-caption">{t("Not installed")}</div>}
            </div>
            <button type="button" className="dg-button" onClick={e => {
              const row = e.currentTarget.closest(".dg-form-row")!;
              (row.nextElementSibling ?? row.previousElementSibling)?.querySelector("button")?.focus();
              if (entries.length === 1) row.closest<HTMLElement>(".settings-page")?.focus({ preventScroll: true });
              change({ [group]: entries.filter(item => item.id !== entry.id) });
            }}>{t(ignored ? "Unignore" : "Clear")}</button>
          </FormRow>;
        })}
      </div>
    </FormGroup>;
  })}</>;
}

export function Diagnostics({ prefs, apps, change, t, locale, lastCheck, relaunch, failures, report }:
  PageProps & Pick<SessionProps, "failures" | "report"> & {
  lastCheck: number | null;
  relaunch: () => void;
}) {
  const [permission, grant] = useState<"fullDiskAccess" | "appManagement" | "appStoreHelper">();
  const [operation, set] = useState<"Checking…" | "Restarting…">();
  const [setup, show] = useState(false);
  const [restart, ask] = useState<"ask" | "restart">();
  const timers = useDemoTimers();
  const root = useRef<HTMLDivElement>(null);
  function check(operation: "Checking…" | "Restarting…") {
    set(operation);
    timers.start("helper", 900, () => set(undefined));
  }
  const granted = <span className="pd-success"><CircleCheck size={14} />{t("Granted")}</span>;
  return <>
    <div ref={root} tabIndex={-1} className="pd-permissions">
      <FormGroup heading={t("card.Permissions")}>
        {(["appManagement", "fullDiskAccess"] as const).map(key => <FormRow key={key} data-setting={key} className="pd-line">
          <div>{t("field." + key)}<div className="pd-caption">{t(key === "appManagement" ? "diag.management" : "diag.access")}</div></div>
          {prefs[key] ? granted : <button type="button" className="dg-button" onClick={e => {
            e.currentTarget.focus({ preventScroll: true });
            grant(key);
          }}>{t("Grant…")}</button>}
        </FormRow>)}
        <FormRow data-setting="appStoreHelper">
          <div className="pd-pair">{t("field.appStoreHelper")}
            {prefs.appStoreHelper ? <span className="pd-success"><CircleCheck size={14} />{t("Enabled")}</span>
              : <button type="button" className="dg-button" onClick={() => grant("appStoreHelper")}>{t("Enable…")}</button>}
          </div>
          {prefs.appStoreHelper && <>
            <p className="pd-caption" role="status">{t(operation ?? "Responding — App Store updates will work")}</p>
            <div className="pd-actions">
              <button type="button" className="dg-button" disabled={!!operation} onClick={() => check("Checking…")}>{t("Check")}</button>
              <button type="button" className="dg-button" disabled={!!operation} onClick={() => check("Restarting…")}>{t("Restart Helper…")}</button>
            </div>
          </>}
        </FormRow>
        <FormRow description={t("Just granted a permission? It may not take effect until DuoUpdater relaunches.")}>
          <div className="pd-actions">
            <button className="dg-button" type="button" onClick={e => {
              e.currentTarget.focus({ preventScroll: true });
              show(true);
            }}>{t("Run Setup Again…")}</button>
            <button className="dg-button" type="button" onClick={e => {
              e.currentTarget.focus({ preventScroll: true });
              ask("ask");
            }}>{t("Relaunch DuoUpdater")}</button>
          </div>
        </FormRow>
      </FormGroup>
    </div>
    <FormGroup>
      <FormRow data-setting="lastChecked" className="pd-pair">{t("field.lastChecked")}
        <span className="pd-caption">{lastCheck && new Intl.DateTimeFormat(locale,
          { dateStyle: "medium", timeStyle: "short" }).format(lastCheck)}</span>
      </FormRow>
    </FormGroup>
    <FormGroup heading={t("field.recentFailures")} footer={t("diag.failures")}>
      <FormRow data-setting="recentFailures">
        <Checkbox label={t("Offer to report failed updates")} checked={prefs.offerReports}
          onChange={offerReports => change({ offerReports })} />
      </FormRow>
      {failures.length ? failures.map(event => <FormRow key={event.id + event.at} className="pd-pair">
        <span>{apps.find(app => app.bundleID === event.id)?.name} · {event.version}
          <small className="pd-caption">{new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(event.at)}</small>
        </span>
        <button type="button" className="dg-button" onClick={() => report(event)}>{t("Report this problem…")}</button>
      </FormRow>) : <FormRow className="pd-caption">{t("No failed updates recorded.")}</FormRow>}
    </FormGroup>
    <FormGroup heading={t("field.recipes")} footer={t("diag.recipes")}>
      <div className="pd-anchor" data-setting="recipes">
        <FormRow data-setting="recipe-orbit" className="pd-pair">
          <span className="pd-icon-label"><AppWindow size={18} />Orbit</span><span className="pd-success"><Check size={14} />2.1</span>
        </FormRow>
      </div>
    </FormGroup>
    <Alert open={!!permission} title={permission ? t("field." + permission) : t("card.Permissions")} message={t("demo.notice")}
      onCancel={() => grant(undefined)} onAfterClose={() => {
        if (document.activeElement === document.body) root.current?.focus({ preventScroll: true });
      }}>
      <button type="button" className="dg-button" data-primary="" onClick={() => {
        if (permission) change({ [permission]: true });
        grant(undefined);
      }}>{t(permission === "appStoreHelper" ? "Enable…" : "Grant…")}</button>
      <button type="button" className="dg-button" onClick={() => grant(undefined)}>{t("Cancel")}</button>
    </Alert>
    <Sheet open={setup} title={t("Run Setup Again…")} onCancel={() => show(false)}>
      <p>{t("demo.notice")}</p>
      {(["appManagement", "fullDiskAccess", "appStoreHelper"] as const).map(key =>
        <Checkbox key={key} label={t("field." + key)} checked={prefs[key]} onChange={value => change({ [key]: value })} />)}
      <div className="dg-sheet-actions"><button type="button" className="dg-button" data-primary="" onClick={() => show(false)}>
        {t("demo.close")}
      </button></div>
    </Sheet>
    <Alert open={restart === "ask"} onAfterClose={() => { if (restart === "restart") relaunch(); }}
      title={t("Relaunch DuoUpdater")} message={t("demo.notice")} onCancel={() => ask(undefined)}>
      <button type="button" className="dg-button" onClick={() => ask("restart")}>{t("Relaunch DuoUpdater")}</button>
      <button type="button" className="dg-button" onClick={() => ask(undefined)}>{t("Cancel")}</button>
    </Alert>
  </>;
}
