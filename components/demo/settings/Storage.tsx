import { useState } from "react";
import { Search } from "lucide-react";
import { FormGroup, FormRow } from "@duoupdater/glass/forms";
import { Popover } from "@duoupdater/glass/overlays";
import { useDemoTimers } from "../useDemoTimers";
import type { PageProps } from "./Updater";

type Item = [name: string, detail: string, path: string, mb: number];

export function Storage({ prefs, t, locale, change, manage }: PageProps & { manage: () => void }) {
  const [refreshed, refresh] = useState(false);
  const [freed, note] = useState("");
  const timers = useDemoTimers();
  const cache = "~/Library/Caches/DuoUpdater/";
  const support = "~/Library/Application Support/DuoUpdater/";
  const local = prefs.backups.filter(row => !row.external).reduce((sum, row) => sum + row.mb, 0);
  const caches: Item[] = [
    ["Release note images", "changelogImages", cache + "Images", 8],
    ["Web and download cache", "networkCache", cache, 16],
    ["Homebrew formula icons", "formulaIcons", cache + "Icons", 4],
    ["duo command-line cache", "cliCache", cache + "CLI", 2],
    ["Update archive cache", "installerArchives", cache + "Archives", 120],
  ];
  const data: Item[] = [
    ["Backups on this Mac", "backups", support + "Backups", local],
    ["Backup index", "backupIndex", support + "Index", prefs.backups.length ? 0.3 : 0],
    ["History and network log", "history", support + "History", 3],
    ["Release notes", "releaseNotes", support + "Notes", 7],
    ["Update check state", "checkState", support + "State", 1],
  ];
  const system: Item[] = [
    ["field.appleDeveloperSignIn", "appleDeveloperSession", "~/Library/WebKit/DuoUpdater", prefs.appleDeveloperSignIn ? 1.2 : 0],
    ["Cookies", "httpStorage", "~/Library/HTTPStorages/DuoUpdater", 0.1],
    ["Settings", "preferences", "~/Library/Preferences", 0.1],
  ];
  const size = new Intl.NumberFormat(locale, { style: "unit", unit: "megabyte", maximumFractionDigits: 1 });
  const sum = (rows: Item[]) => rows.reduce((mb, row) => mb + row[3], 0);
  const clearable = prefs.cachesCleared ? 0 : sum(caches);
  function rows(items: Item[], anchor?: string) {
    return items.map(([label, key, path, mb], index) => {
      const amount = items === caches && prefs.cachesCleared ? 0 : mb;
      return <FormRow key={key} data-setting={!index ? anchor : undefined} className="pd-storage-item">
        <div>{t(label)}
          <div className="pd-caption">{t("storage." + key)}</div>
          {!!amount && <code title={path}>{path}</code>}
          {key === "backups" && <button type="button" className="dg-button" onClick={manage}>{t("Manage…")}</button>}
        </div>
        <span>{amount ? size.format(amount) : t("None")}</span>
        {amount > 0 && <Popover trigger={<Search size={14} />} label={t("Show in Finder") + " — " + t(label)} className="pd-link">
          <strong>{path}</strong><p>{t("demo.notice")}</p>
        </Popover>}
      </FormRow>;
    });
  }
  return <>
    <FormGroup>
      <FormRow className="pd-pair">
        <div>{t("Used by DuoUpdater")}<strong className="pd-size">{size.format(clearable + sum(data) + sum(system))}</strong></div>
        <button type="button" className="dg-button" onClick={() => {
          refresh(true);
          timers.cancel("refresh");
          timers.start("refresh", 1800, () => refresh(false));
        }}>{t(refreshed ? "Refreshed" : "Refresh")}</button>
      </FormRow>
    </FormGroup>
    <FormGroup heading={t("card.Caches")} footer={t("storage.cache")}>
      {rows(caches)}
      <FormRow data-setting="storageCaches" className="pd-pair">
        <span role="status" className="pd-caption">{freed || (clearable
          ? t("%@ can be cleared", undefined, size.format(clearable)) : t("Nothing to clear"))}</span>
        <button type="button" disabled={!clearable} className="dg-button" onClick={() => {
          change({ cachesCleared: true });
          note(t("Cleared %@", undefined, size.format(clearable)));
          timers.start("freed", 2500, () => note(""));
        }}>{t("field.storageCaches")}</button>
      </FormRow>
    </FormGroup>
    <FormGroup heading={t("field.storageAppData")} footer={t("storage.data")}>{rows(data, "storageAppData")}</FormGroup>
    <FormGroup heading={t("field.storageSystem")} footer={t("storage.system")}>{rows(system, "storageSystem")}</FormGroup>
  </>;
}
