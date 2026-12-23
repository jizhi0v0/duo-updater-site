import { useRef, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Server } from "lucide-react";
import { Checkbox, FormGroup, FormRow, TextField } from "@duoupdater/glass/forms";
import { ActionMenu, Alert, Popover, Sheet } from "@duoupdater/glass/overlays";
import type { Translate } from "@/lib/demo";
import { useDemoTimers } from "../useDemoTimers";
import type { RemoteHost } from "./preferences";
import type { PageProps } from "./Updater";
import "./host.css";

const blank: RemoteHost = {
  id: "", connectionID: "", name: "", host: "", user: "", port: "", identity: "", background: true, cli: "unknown",
};
const aliases = ["studio.example", "workshop.example"];

function endpoint(host: RemoteHost) {
  return (host.user ? host.user + "@" : "") + host.host + (host.port ? ":" + host.port : "");
}

function status({ cli }: RemoteHost, t: Translate) {
  return cli === "ready" ? t("CLI %@ · Verified", undefined, "0.5.50")
    : t(cli === "missing" ? "Linux CLI is missing" : "CLI not checked");
}

// Accept an alias, [user@]host[:port], or an SSH URI. Parse once for
// display, duplicate detection and the in-memory CLI record. A bare IPv6
// literal is one address. Only a bracketed literal can carry an inline port.
function destination(draft: RemoteHost) {
  const address = draft.host.trim();
  const uri = /^ssh:\/\//i.test(address);
  const authority = uri ? address.slice(6) : address;
  const user = draft.user.trim();
  const port = draft.port.trim();
  // Match RemoteLinuxClient.Destination in 0.5.50. After the URI prefix
  // the native editor accepts neither path separators nor IPv6 zone IDs.
  if (!/^[a-zA-Z0-9_.:@[\]-]+$/.test(authority) || (uri && (user || port))) return;
  const at = authority.indexOf("@");
  const login = at < 0 ? user : authority.slice(0, at);
  if (at >= 0 && (!login || user)) return;
  if (login && !/^[a-zA-Z0-9_.-]+$/.test(login)) return;
  const host = authority.slice(at + 1);
  if (!host || host.startsWith("-") || host.includes("@")) return;
  const literal = !host.startsWith("[") && host.indexOf(":") !== host.lastIndexOf(":");
  if ((uri && literal) || (!literal && host.endsWith(":"))) return;
  try {
    const parsed = new URL("ssh://" + (literal ? "[" + host + "]" : host));
    if (!parsed.hostname || (parsed.port && port) || parsed.port === "0") return;
    const number = parsed.port || (port ? String(Number(port)) : "");
    const name = parsed.hostname;
    const full = (login ? login + "@" : "") + name + (number ? ":" + number : "");
    const device = {
      ...draft, name: draft.name.trim(), identity: draft.identity.trim(),
      host: uri ? "ssh://" + full : name, user: uri ? "" : login, port: uri ? "" : number,
    };
    return { device, key: JSON.stringify([login, name.toLowerCase(), number]) };
  } catch {
    return;
  }
}

function Editor({ prefs, change, t, original, dismiss, inspect }: PageProps & {
  original: RemoteHost;
  dismiss: () => void;
  inspect: (complete: () => void) => void;
}) {
  const [draft, update] = useState(original);
  const [testing, test] = useState(false);
  const testButton = useRef<HTMLButtonElement>(null);
  const [dialog, confirm] = useState<"remove" | "sync" | "removed">();
  const [removeCLI, toggle] = useState(false);
  const port = draft.port.trim();
  const invalid = !!port && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535);
  const parsed = invalid ? undefined : destination(draft);
  const key = parsed?.key;
  const device = parsed?.device ?? draft;
  const route = endpoint(device);
  const conflict = !parsed && !!draft.host.trim();
  const duplicate = !!key && prefs.hosts.some(host => host.id !== original.id && destination(host)?.key === key);
  const disabled = testing || !key || duplicate;
  const sameRoute = !!original.id && !!key && key === destination(original)?.key && device.identity === original.identity;
  if (sameRoute && device.cli === "unknown") {
    device.cli = prefs.hosts.find(host => host.id === original.id)?.cli ?? "unknown";
  }
  function connection(patch: Partial<RemoteHost>) {
    update({ ...draft, ...patch, cli: "unknown" });
  }
  function record(cli: RemoteHost["cli"], install = false) {
    if (!key) return;
    update({ ...draft, cli });
    // An inspection of the saved connection is independent of a pending
    // name or schedule edit. Never apply it to a different draft route.
    if (sameRoute || install) change(current => ({
      hosts: sameRoute ? current.hosts.map(host => host.id === original.id ? { ...host, cli } : host) : current.hosts,
      remoteTools: install ? [...current.remoteTools, key] : current.remoteTools,
    }));
  }
  function save() {
    if (disabled) return;
    // A new route invalidates even an in-flight result. Renaming a host or
    // changing its schedule keeps the same connection and check history.
    const id = original.id || crypto.randomUUID();
    const saved = { ...device, id, connectionID: sameRoute ? original.connectionID : crypto.randomUUID() };
    const hosts = original.id ? prefs.hosts.map(host => host.id === id ? saved : host)
      : [...prefs.hosts, saved];
    change({ hosts });
    dismiss();
  }

  return <>
    <form className="pd-host" autoComplete="off" onSubmit={event => { event.preventDefault(); save(); }}>
      <fieldset disabled={testing}>
        <label htmlFor="pd-host-name">{t("Name")}</label>
        <TextField id="pd-host-name" label={t("Name")} placeholder={t("Display name (optional)")} data-initial-focus=""
          value={draft.name} onChange={e => update({ ...draft, name: e.target.value })} />
        <label htmlFor="pd-host-address">{t("Host")}</label>
        <div>
          <TextField id="pd-host-address" label={t("Host")} placeholder={t("SSH alias or user@host")}
            value={draft.host} onChange={e => connection({ host: e.target.value })} />
          <ActionMenu label={t("SSH Config")} items={aliases.map(host => ({
            label: host, action: () => connection({ host, user: "", port: "", identity: "" }),
          }))}>{trigger => <button type="button" className="dg-button pd-icon-label" {...trigger}>
            {t("SSH Config")}<ChevronDown size={12} /></button>}</ActionMenu>
        </div>
        <label htmlFor="pd-host-user">{t("User")}</label>
        <div>
          <TextField id="pd-host-user" label={t("User")} placeholder={t("SSH default")}
            value={draft.user} onChange={e => connection({ user: e.target.value })} />
          <label htmlFor="pd-host-port">{t("Port")}</label>
          <TextField id="pd-host-port" inputMode="numeric" label={t("Port")} placeholder={t("SSH default")}
            aria-invalid={!!invalid} value={draft.port} onChange={e => connection({ port: e.target.value })} />
        </div>
        <label htmlFor="pd-host-path">{t("Identity file")}</label>
        <div>
          <TextField id="pd-host-path" readOnly label={t("Identity file")} placeholder={t("SSH identity file (optional)")}
            value={draft.identity} />
          <button type="button" className="dg-button" onClick={() => connection({ identity: draft.identity ? "" : "~/Demo/identity" })}>
            {t(draft.identity ? "Clear" : "Choose…")}
          </button>
        </div>
        <Checkbox label={t("Include in background checks")} checked={draft.background}
          onChange={background => update({ ...draft, background })} />
      </fieldset>
      {(invalid || conflict || duplicate) && <div className="pd-warning" role="alert">
        {t(invalid ? "demo.port" : conflict ? "remote.address" : "demo.duplicate")}
      </div>}
      <div className="pd-caption">{t("demo.notice")} {!original.id && t("remote.notice")}</div>
      <div className="pd-actions">
        <button ref={testButton} className="dg-button" type="button" disabled={disabled} onClick={() => {
          if (!key) return;
          test(true);
          inspect(() => {
            test(false);
            record(prefs.remoteTools.includes(key) ? "ready" : "missing");
          });
        }}>{t(testing ? "Checking…" : "Test Connection")}</button>
        {device.cli !== "unknown" && <Popover className="dg-button" label={t("SSH Security")} trigger={t("SSH Security")}>
          <strong>{route}</strong><p>{t("SSH agent forwarding is disabled.")}</p><p>{t("demo.notice")}</p>
        </Popover>}
      </div>
      <div className="pd-host-cli">
        <strong>{t("Remote CLI")}</strong><div role="status">{status(device, t)}</div>
        {device.cli === "unknown" && <p className="pd-caption">{t("remote.test")}</p>}
        {device.cli === "missing" && <button className="dg-button" type="button" disabled={disabled} onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          confirm("sync");
        }}>{t("Install Remote CLI")}</button>}
      </div>
      {sameRoute && <details><summary>{t("page.diagnostics")}</summary><p>{route} · {status(device, t)}</p></details>}
      <div className="dg-sheet-actions">
        {original.id && <button className="dg-button" type="button" data-danger="" disabled={testing} onClick={e => {
          e.currentTarget.focus({ preventScroll: true });
          toggle(false);
          confirm("remove");
        }}>{t("Remove Host…")}</button>}
        <button type="button" className="dg-button" onClick={dismiss}>{t("Cancel")}</button>
        <button type="submit" className="dg-button" data-primary="" disabled={disabled}>{t(original.id ? "Save" : "Add Host")}</button>
      </div>
    </form>
    <Alert open={dialog === "sync"} onCancel={() => confirm(undefined)} title={t("Sync Remote CLI?")}
      onAfterClose={() => { if (device.cli === "ready") testButton.current?.focus({ preventScroll: true }); }}
      message={<><strong>{route}</strong><p>{t("remote.sync")}</p><p>{t("demo.notice")}</p></>}>
      <button className="dg-button" type="button" onClick={() => {
        record("ready", true);
        confirm(undefined);
      }}>{t("Install Remote CLI")}</button>
      <button className="dg-button" type="button" data-initial-focus="" onClick={() => confirm(undefined)}>{t("Cancel")}</button>
    </Alert>
    <Alert open={dialog === "remove"} onCancel={() => confirm(undefined)} title={t("Remove Host?")}
      onAfterClose={() => { if (dialog === "removed") dismiss(); }}
      message={<>
        <strong>{endpoint(original)}</strong>
        <p>{t("By default, only the saved connection on this Mac is removed.")}</p>
        {sameRoute && device.cli === "ready" ? <>
          <Checkbox label={t("Also remove the verified Duo CLI from this host")} checked={removeCLI} onChange={toggle} />
          <p>{t("Other versions stay on the host. Other clients using this file may need to reinstall it.")}</p>
        </> : <p>{t("To uninstall Duo CLI, test the saved connection and verify the CLI first.")}</p>}
      </>}>
      <button type="button" data-danger="" className="dg-button" onClick={() => {
        change({
          hosts: prefs.hosts.filter(host => host.id !== original.id),
          remoteTools: removeCLI ? prefs.remoteTools.filter(item => item !== key) : prefs.remoteTools,
        });
        // Finish closing the child modal before restoring focus outside
        // the host editor. The original edit button has been removed.
        confirm("removed");
      }}>{t("Remove Host")}</button>
      <button type="button" data-initial-focus="" className="dg-button" onClick={() => confirm(undefined)}>{t("Cancel")}</button>
    </Alert>
  </>;
}

export function RemoteHosts({ addOnly = false, ...props }: PageProps & { addOnly?: boolean }) {
  const { t, prefs } = props;
  const [original, edit] = useState(blank);
  const [open, show] = useState(false);
  const timers = useDemoTimers();
  const add = useRef<HTMLButtonElement>(null);
  function launch(button: HTMLButtonElement, host: RemoteHost) {
    button.focus({ preventScroll: true });
    edit(host);
    show(true);
  }
  const dismiss = () => {
    // The editor is still mounted during the sheet's exit transition.
    timers.cancel("connection");
    show(false);
  };
  return <>
    {addOnly ? <button type="button" ref={add} className="dg-button" data-primary=""
      onClick={e => launch(e.currentTarget, blank)}>{t("Add Host…")}</button> : <FormGroup>
      {prefs.hosts.map(host => <FormRow key={host.id}>
        <button type="button" className="pd-disk pd-host-row" onClick={e => launch(e.currentTarget, host)}>
          <Server size={20} /><span>{host.name || endpoint(host)}
            {host.name && <small>{endpoint(host)}</small>}
            <small>{status(host, t)}</small>
            {!host.background && <small>{t("Manual checks only")}</small>}
          </span>
          {host.cli === "missing" && <small>{t("Setup required")}</small>}
          <ChevronRight size={13} />
        </button>
      </FormRow>)}
      <FormRow>
        <button type="button" ref={add} className="dg-button pd-icon-label" onClick={e => launch(e.currentTarget, blank)}>
          <Plus size={14} />{t("Add Host…")}
        </button>
      </FormRow>
    </FormGroup>}
    <Sheet open={open} title={t(original.id ? "Edit Host" : "Add Host")} width={510}
      onCancel={dismiss} onAfterClose={() => {
        if (original.id && !prefs.hosts.some(host => host.id === original.id)) add.current?.focus({ preventScroll: true });
      }}>
      <Editor {...props} original={original} dismiss={dismiss}
        inspect={complete => timers.start("connection", 550, complete)} />
    </Sheet>
  </>;
}
