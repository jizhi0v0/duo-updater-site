import { useState } from "react";
import { Check, Folder, FolderOpen, Plus } from "lucide-react";
import { Checkbox, FormGroup, FormRow, InfoButton, Picker } from "@duoupdater/glass/forms";
import { Sheet } from "@duoupdater/glass/overlays";
import { useDemoTimers } from "../useDemoTimers";
import { ExampleAction } from "./ExampleAction";
import type { PageProps } from "./Updater";

export function Notifications({ prefs, change, t }: PageProps) {
  return <FormGroup heading={t("card.NotifyMeAboutUpdatesTo")} footer={t("notify.footer")}>
    {(["notifyApps", "notifyCLITools", "notifyHomebrew"] as const).map(key => <FormRow data-setting={key} key={key}>
      <Checkbox label={t("field." + key)} checked={prefs[key]} onChange={checked => change({ [key]: checked })} />
    </FormRow>)}
  </FormGroup>;
}

const builtIn = ["/Applications", "/Applications/Utilities", "~/Applications", "/Library/Input Methods", "~/Library/Input Methods"];
const sampleFolders = ["/Volumes/Studio/Apps", "~/Tools", "/Volumes/Demo/Utilities", "/Applications"];

export function Folders({ prefs, change, t }: PageProps) {
  const [open, show] = useState(false);
  const [folder, choose] = useState(sampleFolders[0]);
  const [duplicate, warn] = useState(false);
  const dismiss = () => show(false);
  return <>
    <FormGroup heading={t("field.scanFolders")} footer={t("folders.detail")}>
      {!prefs.folders.length && <FormRow className="pd-caption">{t("No extra folders yet.")}</FormRow>}
      {prefs.folders.map(path => <FormRow key={path} className="pd-pair">
        <span className="pd-path"><Folder size={17} />{path}</span>
        <button type="button" className="dg-button" onClick={() => {
          change({ folders: prefs.folders.filter(other => other !== path) });
          warn(false);
        }}>{t("Remove")}</button>
      </FormRow>)}
      <FormRow data-setting="scanFolders" className="pd-pair">
        <button type="button" className="dg-button pd-icon-label" onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          warn(false);
          show(true);
        }}><Plus size={14} />{t("Add Folder…")}</button>
        {duplicate && <span className="pd-caption" role="status">{t("That folder is already covered.")}</span>}
      </FormRow>
    </FormGroup>
    <FormGroup heading={t("field.builtInFolders")} footer={t("folders.always")}>
      {builtIn.map((path, i) => <FormRow key={path} data-setting={i === 0 ? "builtInFolders" : undefined}>
        <span className="pd-path"><Folder size={17} />{path}</span>
      </FormRow>)}
    </FormGroup>
    <Sheet open={open} onCancel={dismiss} title={t("Choose a folder containing apps or command-line tools.")}>
      <p className="pd-caption">{t("demo.notice")}</p>
      <div className="pd-choices">
        {sampleFolders.map(path => <button type="button" key={path} aria-pressed={folder === path}
          className="pd-path" onClick={() => choose(path)}><FolderOpen size={18} />{path}</button>)}
      </div>
      <div className="dg-sheet-actions">
        <button type="button" className="dg-button" onClick={dismiss}>{t("Cancel")}</button>
        <button type="button" className="dg-button" data-primary="" onClick={() => {
          if (builtIn.includes(folder) || prefs.folders.includes(folder)) warn(true);
          else change({ folders: [...prefs.folders, folder] });
          dismiss();
        }}>{t("Add")}</button>
      </div>
    </Sheet>
  </>;
}

export function Updates({ prefs, change, t }: PageProps) {
  const [status, check] = useState<"idle" | "checking" | "current">("idle");
  const timers = useDemoTimers();
  return <>
    <FormGroup footer={t("updates.detail")}>
      <FormRow data-setting="selfUpdateCheck" className="pd-pair pd-about">
        <img src="/demo/updater.png" alt="" width={52} height={52} />
        <div><strong>DuoUpdater</strong><div className="pd-caption">0.5.50 (182)</div>
          <ExampleAction t={t} link label={t("Source code on GitHub")}>github.com/jizhi0v0/duo-updater</ExampleAction>
        </div>
        <button type="button" className="dg-button" data-primary="" disabled={status === "checking"} onClick={() => {
          check("checking");
          timers.start("check", 750, () => check("current"));
        }}>{t(status === "checking" ? "Checking…" : "field.selfUpdateCheck")}</button>
        {status === "current" && <span className="pd-success" role="status"><Check size={15} />{t("Up to date")}</span>}
      </FormRow>
      <FormRow data-setting="releaseChannel" description={t(prefs.channel === "Stable" ? "updates.stable" : "updates.beta")}>
        <Picker label={t("field.releaseChannel")} trailing value={prefs.channel}
          options={([{ value: "Stable", label: t("Stable") }, { value: "Beta", label: t("Beta") }] as const)}
          onChange={channel => { timers.cancel("check"); check("idle"); change({ channel }); }} />
      </FormRow>
    </FormGroup>
    <FormGroup>
      <FormRow data-setting="silentSelfUpdate">
        <Checkbox label={t("field.silentSelfUpdate")} checked={prefs.silentSelfUpdate}
          description={t("updates.silent")} accessory={<InfoButton label={t("More information")} text={t("updates.help")} />}
          onChange={silentSelfUpdate => change({ silentSelfUpdate })} />
      </FormRow>
    </FormGroup>
    <FormGroup>
      <FormRow data-setting="reportProblem" className="pd-line">
        <div>{t("field.reportProblem")}<div className="pd-caption">{t("updates.report")}</div></div>
        <ExampleAction t={t} label={t("Open GitHub…")} title={t("field.reportProblem")}>
          <p>DuoUpdater 0.5.50 (182) · {t(prefs.channel)} · macOS 27.3</p>
        </ExampleAction>
      </FormRow>
    </FormGroup>
  </>;
}
