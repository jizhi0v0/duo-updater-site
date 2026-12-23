import { useState } from "react";
import { HardDrive, Folder } from "lucide-react";
import { Checkbox, FormGroup, FormRow, Picker } from "@duoupdater/glass/forms";
import { Alert, Sheet } from "@duoupdater/glass/overlays";
import { useDemoTimers } from "../useDemoTimers";
import type { Backup } from "./preferences";
import type { PageProps } from "./Updater";

function size(rows: Backup[], locale: string) {
  return new Intl.NumberFormat(locale, { style: "unit", unit: "megabyte" })
    .format(rows.reduce((total, row) => total + row.mb, 0));
}

function Cleanup({ prefs, apps, change, t, locale, dismiss }: PageProps & { dismiss: () => void }) {
  // A running update can replace a selected copy while the sheet is open.
  // Its replacement is a different backup and starts unchecked.
  const [chosen, setSelected] = useState(prefs.backups);
  const selected = prefs.backups.filter(row => chosen.includes(row));
  const all = selected.length === prefs.backups.length;
  return <>
    <small>{t("backup.delete")}</small>
    <div className="pd-backup-list">
      {prefs.backups.map(row => {
        const app = apps.find(item => item.bundleID === row.id);
        return <label key={row.id}>
          <input type="checkbox" checked={selected.includes(row)} onChange={event => setSelected(event.target.checked
            ? [...selected, row] : selected.filter(item => item !== row))} />
          {app && <img src={app.icon} width={32} height={32} alt="" />}
          <span>{app?.name ?? row.id}<small>
            {t(row.external ? "On the backup disk" : "On this Mac")} · {row.version}
            {app && row.version !== app.installed && <> → <b>{app.installed}</b></>}
          </small></span>
          <span>{size([row], locale)}</span>
        </label>;
      })}
    </div>
    <div className="dg-sheet-actions">
      <button className="dg-button" type="button" style={{ marginRight: "auto" }}
        onClick={() => setSelected(all ? [] : prefs.backups)}>{t(all ? "Deselect All" : "Select All")}</button>
      <button className="dg-button" type="button" data-initial-focus="" onClick={dismiss}>{t("Cancel")}</button>
      <button className="dg-button" type="button" data-primary="" disabled={!selected.length} onClick={() => {
        change(({ backups }) => ({ backups: backups.filter(row => !selected.includes(row)) }));
        dismiss();
      }}>{selected.length ? t("Delete %lld (%@)", selected.length, size(selected, locale)) : t("Delete")}</button>
    </div>
  </>;
}

export function Backups(props: PageProps) {
  const { prefs, change, t, locale } = props;
  const [dialog, setDialog] = useState<"choose" | "handoff" | "move" | "cleanup">();
  const [empty, setEmpty] = useState(false);
  const timers = useDemoTimers();
  const dismiss = () => setDialog(undefined);
  const local = prefs.backups.filter(row => !row.external);
  function choose(external: boolean) {
    if (external && !prefs.external && local.length) setDialog(dialog === "choose" ? "handoff" : "move");
    else { change({ external }); dismiss(); }
  }
  return <>
    <FormGroup heading={t("card.RestorePoints")} footer={t("backup.footer")}>
      {(["keepBackups", "pruneOrphanBackups"] as const).map(key => <FormRow key={key} data-setting={key}>
        <Checkbox label={t("field." + key)} checked={prefs[key]} onChange={value => change({ [key]: value })} />
      </FormRow>)}
    </FormGroup>
    <FormGroup heading={t("field.backupLocation")} footer={t(prefs.external ? "backup.ready" : "backup.external")}>
      {[false, true].map(external => {
        const rows = prefs.backups.filter(row => row.external === external);
        return <FormRow key={String(external)} data-setting={!external ? "backupLocation" : undefined}>
          <button type="button" className="pd-disk" aria-pressed={prefs.external === external}
            onClick={event => { event.currentTarget.focus({ preventScroll: true }); choose(external); }}>
            <HardDrive size={24} />
            <span>{t(external ? "Backup disk" : "This Mac")}
              <small>{t("Backups: %@", undefined, size(rows, locale))}</small>
            </span>
          </button>
        </FormRow>;
      })}
      <FormRow><button className="pd-disk" type="button" onClick={event => {
        event.currentTarget.focus({ preventScroll: true }); setDialog("choose");
      }}><Folder size={22} />{t("Choose another folder…")}</button></FormRow>
    </FormGroup>
    <FormGroup heading={t("page.storage")} footer={t("backup.compression")}>
      {!!local.length && prefs.external && <FormRow className="pd-pair">
        <span>{t("On this Mac")} · {size(local, locale)}</span>
        <button className="dg-button" type="button" onClick={() => change({
          backups: prefs.backups.map(row => ({ ...row, external: true })),
        })}>{t("Copy Now")}</button>
      </FormRow>}
      <FormRow>
        <Picker trailing label={t("Compression")} value={prefs.compression}
          options={([{ value: "Faster", label: t("Faster") }, { value: "Smaller", label: t("Smaller") }] as const)}
          onChange={compression => change({ compression })} />
      </FormRow>
      <FormRow className="pd-pair">
        <span role="status">{empty && t("No backups to delete")}</span>
        <button className="dg-button" type="button" onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          if (prefs.backups.length) setDialog("cleanup");
          else {
            timers.cancel("empty");
            setEmpty(true);
            timers.start("empty", 2500, () => setEmpty(false));
          }
        }}>{t("Clean Up…")}</button>
      </FormRow>
    </FormGroup>
    <Sheet open={dialog === "choose"} onCancel={dismiss}
      onAfterClose={() => { if (dialog === "handoff") setDialog("move"); }} title={t("Choose another folder…")}>
      <p>{t("backup.choose")}</p>
      <span><Folder size={16} /> {t("Backup disk")} / DuoUpdater</span>
      <div className="dg-sheet-actions">
        <button className="dg-button" type="button" onClick={dismiss}>{t("Cancel")}</button>
        <button className="dg-button" type="button" data-primary="" onClick={() => choose(true)}>{t("Use This Folder")}</button>
      </div>
    </Sheet>
    <Alert open={dialog === "move"} onCancel={dismiss}
      title={t("backup.move", undefined, t("Backup disk"))} message={t("backup.message", local.length, size(local, locale))}>
      <button className="dg-button" type="button" data-primary="" onClick={() => {
        change({ external: true, backups: prefs.backups.map(row => ({ ...row, external: true })) }); dismiss();
      }}>{t("Copy Them Over")}</button>
      <button className="dg-button" type="button" onClick={() => { change({ external: true }); dismiss(); }}>
        {t("Leave Them on This Mac")}
      </button>
      <button className="dg-button" type="button" data-initial-focus="" onClick={dismiss}>{t("Cancel")}</button>
    </Alert>
    <Sheet open={dialog === "cleanup"} onCancel={dismiss} title={t("Delete backups")} width={620} height={470}>
      <Cleanup {...props} dismiss={dismiss} />
    </Sheet>
  </>;
}
