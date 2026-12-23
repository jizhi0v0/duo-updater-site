import { Coffee, Package, RefreshCw, Server, SquareTerminal } from "lucide-react";
import { DetailPane, type SourceSection } from "@duoupdater/glass/collections";
import type { Translate } from "@/lib/demo";
import { Spinner } from "../PopoverGlyph";
import type { useRemoteChecks } from "../useRemoteChecks";
import type { ExampleTool, Groups } from "../ToolGroups";
import { RemoteHosts } from "../settings/RemoteHosts";
import type { PageProps } from "../settings/Updater";
import type { RemoteHost } from "../settings/preferences";

export function ToolIcon({ group, size }: { group: string; size: number }) {
  const Icon = group === "Homebrew" ? Coffee : SquareTerminal;
  return <Icon size={size} strokeWidth={1.6} />;
}

export function toolVersion(tools: Groups, tool: ExampleTool, t: Translate) {
  const state = tools.stateOf(tool);
  return state === "done" ? "1.1 · " + t("Up to date") : state === "running" ? t("Installing…") : "1.0 → 1.1";
}

export function ToolDetail({ tools, tool, t, runtime }: {
  tools: Groups; tool: ExampleTool; t: Translate; runtime: boolean;
}) {
  const state = tools.stateOf(tool);
  const group = { name: tool.group, updates: 0 };
  const groupState = tools.stateOf(group);
  const count = tools.countOf(group);
  return <DetailPane label={tool.name} header={<div className="wb-header">
    <ToolIcon group={tool.group} size={42} />
    <div className="wb-summary">
      <strong>{tool.name}</strong>
      <div className="wb-caption">{toolVersion(tools, tool, t)} · {tool.group}</div>
    </div>
    {state === "running" && <Spinner />}
    {state !== "done" && <button className="dg-button" data-primary={state === "pending" || undefined}
      type="button" onClick={e => {
        if (e.detail > 1) return;
        if (state === "running") tools.cancel(tool);
        else tools.update(tool);
      }}>{t(state === "running" ? "Cancel update" : "Update")}</button>}
  </div>}>
    <div className="wb-diff">
      <h3>{tool.group}</h3>
      <dl>
        <dt>{t("Installed by")}</dt><dd>{tool.group}{runtime && (tool.group === "uv" ? " · Python" :
          ["npm", "pnpm"].includes(tool.group) ? " · Node.js" : "")}</dd>
        <dt>{t("Installed")}</dt><dd>{state === "done" ? "1.1" : "1.0"}</dd>
        <dt>{t("Version")}</dt><dd>1.1</dd>
      </dl>
      {count > 0 && <button type="button" className="dg-button" onClick={e => {
        if (e.detail > 1) return;
        if (groupState === "running") tools.cancel(group);
        else tools.update(group);
      }}>{t(groupState === "running" ? "Cancel All" : "Upgrade All")} · {count}</button>}
      <p>{t("demo.notice")}</p>
    </div>
  </DetailPane>;
}

const examples = [
  { name: "demo-editor", installed: "1.2", version: "1.3" },
  { name: "demo-terminal", installed: "2.0", version: "2.0" },
];

export function remotePackages(hosts: RemoteHost[], matches: (label: string) => boolean, t: Translate) {
  const packages = hosts.flatMap(host => host.cli === "ready"
    ? examples.map(item => ({ ...item, id: host.id + "-" + item.name, host }))
    : []).filter(item => matches(item.name) || matches(item.host.name) || matches(item.host.host));
  const groups: SourceSection[] = hosts.map(host => ({
    id: host.id, label: host.name || host.host,
    items: packages.filter(item => item.host === host).map(({ name, installed, version, id }) => ({
      label: name, id, icon: <Package size={20} />,
      detail: installed === version ? t("v%@ · up to date", undefined, installed) : installed + " → " + version,
    })),
  }));
  return { groups, packages };
}

export function RemoteDetail({ selected, manage, checks, ...props }: PageProps & {
  selected?: ReturnType<typeof remotePackages>["packages"][number];
  manage: () => void;
  checks: ReturnType<typeof useRemoteChecks>;
}) {
  const { t, prefs: { hosts } } = props;
  const { checked, checking, refresh } = checks;
  const lastCheck = selected && checked.get(selected.host.connectionID);
  const controls = <>
    {hosts.some(host => host.cli === "ready") && <button type="button" className="dg-button" disabled={checking}
      onClick={refresh}>{checking ? <Spinner label={t("Refreshing remote packages")} /> : <RefreshCw size={13} />}
      {t(checking ? "Refreshing remote packages" : "Check all remote hosts")}</button>}
    <button type="button" className="dg-button" onClick={manage}>{t("Manage Hosts…")}</button>
  </>;
  return <div className="wb-remote">
    {!selected ? <div className="wb-empty">
      <Server size={40} />
      <strong>{t("page.remoteHosts")}</strong>
      <p>{t("subtitle.remoteHosts")}</p>
      {hosts.map(host => <span key={host.id}>{host.name || host.host} · {host.cli === "ready"
        ? t("CLI %@ · Verified", undefined, "0.5.50") : t("Setup required")}</span>)}
    </div> : <DetailPane label={t("Remote Packages")} header={<div className="wb-header">
      <Package size={42} /><div className="wb-summary">
        <strong>{selected.name}</strong>
        <div className="wb-caption">{selected.host.name || selected.host.host}</div>
      </div>
    </div>}>
      <div className="wb-diff">
        <h3>{t("Remote Packages")}</h3>
        <dl>
          <dt>{t("Host")}</dt><dd>{selected.host.host}</dd>
          <dt>{t("Installed")}</dt><dd>{selected.installed}</dd>
          <dt>{t("Version")}</dt><dd>{selected.version}</dd>
          {lastCheck !== undefined && <><dt>{t("Last checked")}</dt>
            <dd>{new Intl.DateTimeFormat(props.locale, { dateStyle: "short", timeStyle: "medium" }).format(lastCheck)}</dd></>}
        </dl>
        <p>{t("demo.notice")}</p>
      </div>
    </DetailPane>}
    <div className="wb-actions">
      <RemoteHosts {...props} addOnly />
      {controls}
    </div>
  </div>;
}
