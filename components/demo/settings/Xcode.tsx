import { useRef, useState } from "react";
import { Check, ChevronDown, RefreshCw, X } from "lucide-react";
import { Checkbox, FormGroup, FormRow, InfoButton, SegmentedControl } from "@duoupdater/glass/forms";
import { ActionMenu, Alert } from "@duoupdater/glass/overlays";
import { useDemoTimers } from "../useDemoTimers";
import { ExampleAction, ExampleSheet } from "./ExampleAction";
import type { Download } from "./preferences";
import type { useXcodeDownload } from "./useXcodeDownload";
import type { PageProps } from "./Updater";

const catalogs = {
  beta: [["27.4 beta", "27.3 RC"], ["26.6 RC"]],
  release: [["27.3", "27.2"], ["26.6", "26.5"], ["16.4"]],
};

// Native help strings include Markdown. The help bubble is plain text.
function plainText(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "");
}

export function Xcode({ t, prefs, change, task }: PageProps & { task: ReturnType<typeof useXcodeDownload> }) {
  const signedIn = prefs.appleDeveloperSignIn;
  const [tab, switchTo] = useState<keyof typeof catalogs>(() =>
    task.active && catalogs.release.flat().includes(task.active.version) ? "release" : "beta");
  const [intent, ask] = useState<"in" | "out" | Download>();
  const [feedback, notify] = useState("");
  const [loading, refresh] = useState(false);
  const timers = useDemoTimers();
  const signIn = useRef<HTMLButtonElement>(null);
  const [expanded, disclose] = useState(() => {
    const groups = new Set(["beta27", "release27"]);
    if (task.active) groups.add(tab + task.active.version.split(".")[0]);
    return groups;
  });
  const [preview, show] = useState({ file: "", open: false });
  const catalog = useRef<HTMLDivElement>(null);
  const dismiss = () => ask(undefined);
  function request(job: Download) {
    if (signedIn) task.start(job);
    else ask(job);
  }
  function item(version: string) {
    const active = task.active?.version === version;
    const done = prefs.downloads.find(job => job.version === version);
    const file = "Xcode-" + version + (done?.action === "download" ? ".xip" : ".app");
    const phase = task.progress < .73 ? "Downloading…" : task.progress < .84 || task.active?.action === "download"
      ? "Verifying…" : task.progress < .94 ? "Expanding…" : "Installing…";
    const ignored = prefs.ignored.some(entry => entry.id === "xcode-" + version);
    return <div key={version} className="pd-pair pd-version" data-version={version}>
      <div>Xcode {version}{done && <div className="pd-caption">
        {done.action === "download" ? <>{file}
          <InfoButton label={t("More information")} text={plainText(t("xcode.archive"))} /></>
          : t(ignored ? "xcode.ignored" : "xcode.installed", undefined, file)}
      </div>}</div>
      {/* Keep the same focusable node from Install to Cancel to Open.
          A background completion must never take focus from another surface. */}
      <div className={active || done ? "pd-actions" : "pd-split"}>
        {active && <>
          <progress value={task.progress} max={1} aria-label={t(phase)} />
          <small>{t(phase)} {Math.floor(task.progress * 100)}%</small>
        </>}
        <button type="button" className={active ? "pd-link" : "dg-button"} data-primary={active || done ? undefined : ""}
          disabled={!active && !done && !!task.active} aria-label={active ? t("Cancel download") : undefined}
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            if (active) task.cancel();
            else if (done) show({ file, open: true });
            else request({ version, action: "install" });
          }}>
          {active ? <X size={14} /> : t(done ? "Open" : signedIn ? "Install" : "Sign In & Install")}
        </button>
        {done && <ExampleAction t={t} label={t("Show in Finder")}>{file}</ExampleAction>}
        {!done && !active && <ActionMenu label={t("field.downloadXcode")} items={[{
          label: t(signedIn ? "Download Only (.xip)" : "Sign In & Download (.xip)"),
          action: () => {
            catalog.current?.querySelector<HTMLButtonElement>(`[data-version="${version}"] [data-primary]`)
              ?.focus({ preventScroll: true });
            request({ version, action: "download" });
          },
        }]}>{trigger => <button type="button" disabled={!!task.active} className="dg-button"
          aria-label={t("field.downloadXcode") + " " + version} {...trigger}><ChevronDown size={12} /></button>}</ActionMenu>}
      </div>
    </div>;
  }
  return <>
    <FormGroup heading={t("field.appleDeveloperSignIn")} footer={t("xcode.footer")}
      accessory={<InfoButton label={t("More information")} text={t("xcode.help")} />}>
      <FormRow data-setting="appleDeveloperSignIn">
        <span className="pd-icon-label">{signedIn && <Check size={16} />}{t(signedIn ? "Signed in" : "Not signed in")}</span>
        <p className="pd-caption">{t("demo.notice")}</p>
      </FormRow>
      <FormRow className="pd-actions">
        <button className="dg-button" type="button" ref={signIn} onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          ask("in");
        }}>{t(signedIn ? "Sign In Again…" : "Sign In…")}</button>
        {signedIn && <button className="dg-button" type="button" data-danger="" onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          ask("out");
        }}>{t("Sign Out and Clear…")}</button>}
        {!!feedback && <span className="pd-caption" role="status">{t(feedback)}</span>}
      </FormRow>
      <FormRow data-setting="renewAppleSession">
        <Checkbox label={t("field.renewAppleSession")} description={t("xcode.renew")}
          checked={prefs.renewAppleSession} onChange={renewAppleSession => change({ renewAppleSession })} />
      </FormRow>
    </FormGroup>
    <FormGroup heading={t("field.downloadXcode")} footer={t("xcode.download")}
      accessory={<InfoButton label={t("More information")} text={plainText(t("xcode.catalog"))} />}>
      <FormRow data-setting="downloadXcode" className="pd-pair">
        <SegmentedControl label={t("field.downloadXcode")} value={tab} onChange={switchTo}
          options={([{ label: t("Betas & RCs"), value: "beta" }, { label: t("Releases"), value: "release" }] as const)} />
        <button type="button" className="pd-link" aria-label={t("Refresh the list")} disabled={loading} onClick={() => {
          refresh(true);
          timers.start("list", 600, () => refresh(false));
        }}><RefreshCw size={14} /></button>
      </FormRow>
      {loading && <FormRow role="status">{t("Loading versions…")}</FormRow>}
      <div ref={catalog} className="pd-anchor">{catalogs[tab].map(versions => {
        const major = versions[0].split(".")[0];
        const id = tab + major;
        return <FormRow key={id}>
          <details open={expanded.has(id)} onToggle={event => {
            const open = event.currentTarget.open;
            disclose(previous => {
              if (previous.has(id) === open) return previous;
              const next = new Set(previous);
              if (open) next.add(id);
              else next.delete(id);
              return next;
            });
          }}>
            <summary>{major === "16" ? t("Older Xcode") : "Xcode " + major}
              <span className="pd-caption"> · {t("%lld versions", versions.length)}</span>
            </summary>
            {versions.map(item)}
          </details>
        </FormRow>;
      })}</div>
    </FormGroup>
    <ExampleSheet t={t} title={t("Open")} open={preview.open} dismiss={() => show({ ...preview, open: false })}>
      {preview.file}
    </ExampleSheet>
    <Alert open={!!intent && intent !== "out"} title={t("field.appleDeveloperSignIn")} message={t("demo.notice")}
      onCancel={() => { notify("Sign-in cancelled"); dismiss(); }} onAfterClose={() => {
        if (!document.activeElement || document.activeElement === document.body) signIn.current?.focus({ preventScroll: true });
      }}>
      <button className="dg-button" type="button" data-primary="" onClick={() => {
        change({ appleDeveloperSignIn: true });
        if (typeof intent === "object") task.start(intent);
        notify("");
        dismiss();
      }}>{t("demo.sample")}</button>
      <button className="dg-button" type="button" onClick={() => { notify("Sign-in cancelled"); dismiss(); }}>{t("Cancel")}</button>
    </Alert>
    <Alert open={intent === "out"} title={t("Sign Out and Clear Session?")} message={t("xcode.signOut")}
      onCancel={dismiss} onAfterClose={() => { if (!signedIn) signIn.current?.focus({ preventScroll: true }); }}>
      <button type="button" className="dg-button" data-danger="" onClick={() => {
        task.cancel();
        change({ appleDeveloperSignIn: false });
        notify("Session cleared");
        dismiss();
      }}>{t("Sign Out and Clear")}</button>
      <button className="dg-button" type="button" data-initial-focus="" onClick={dismiss}>{t("Cancel")}</button>
    </Alert>
  </>;
}
