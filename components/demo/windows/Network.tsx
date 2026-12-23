import { useState } from "react";
import { Activity, Download, ListFilter, Trash2 } from "lucide-react";
import { Picker, SegmentedControl } from "@duoupdater/glass/forms";
import { Window } from "@duoupdater/glass/window";
import { SearchField } from "@duoupdater/glass/navigation";
import { Alert } from "@duoupdater/glass/overlays";
import type { Translate } from "@/lib/demo";
import type { AppList } from "../useAppList";
import { matcher } from "../matcher";

type Props = { list: AppList; locale: string; t: Translate };
const ranges = { "All time": Infinity, "Last 24 hours": 1, "Last 7 days": 7, "Last 30 days": 30 };
const tabs = ["Downloads", "Requests", "Events"] as const;

export function Network({ list, locale, t }: Props) {
  const [tab, changeTab] = useState<typeof tabs[number]>("Downloads");
  const [query, search] = useState("");
  const [range, setRange] = useState<keyof typeof ranges>("All time");
  const [problems, onlyProblems] = useState(false);
  const [confirm, ask] = useState(false);
  const [appFilter, selectApp] = useState<string>();
  const [sort, setSort] = useState("Size");
  const apps = new Map(list.apps.map(app => [app.bundleID, app]));
  const downloads = list.events.filter(event => {
    const source = apps.get(event.id)?.source;
    return event.mb > 0 && source !== "App Store" && source !== "Homebrew";
  });
  const transfers = downloads.filter(event => event.status === "Updated");
  // Transfers are prepended to the session ledger. Number them from the
  // oldest before sorting or filtering, independent of the system clock.
  const requests = [...list.checks, ...downloads.flatMap((event, index) => list.discarded.has(event) ? [] : [
    { ...event, requestID: "download-" + (downloads.length - index) },
  ])]
    .sort((a, b) => b.at - a.at);
  const filtered = matcher(query.trim(), locale);
  const after = Date.now() - ranges[range] * 86400000;
  const visible = requests.filter(event => {
    const app = apps.get(event.id)!;
    return (appFilter ? event.id === appFilter : filtered(app.name) || filtered(app.source)) &&
      event.at >= after && (!problems || event.status === "Failed");
  });
  const time = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "medium" });
  const ledger = new Map<string, { mb: number; count: number; at: number }>();
  for (const transfer of transfers) {
    const { id, mb, at } = transfer;
    const previous = ledger.get(id);
    ledger.set(id, { mb: mb + (previous?.mb ?? 0), count: 1 + (previous?.count ?? 0), at: previous?.at ?? at });
  }
  const totals = [...ledger].sort(([, a], [, b]) => sort === "Size" ? b.mb - a.mb
    : sort === "Recent" ? b.at - a.at : b.count - a.count);
  const events = list.events.filter(event => event.automatic);
  const size = new Intl.NumberFormat(locale, { style: "unit", unit: "megabyte" });
  const total = transfers.reduce((sum, event) => sum + event.mb, 0);
  const today = new Date();
  const monthName = new Intl.DateTimeFormat(locale, { month: "long" });
  const months = [-2, -1, 0].map(offset => {
    const month = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 1);
    const rows = transfers.filter(event => event.at >= month.valueOf() && event.at < end.valueOf());
    return { name: offset ? monthName.format(month) : t("This month"), count: rows.length,
      mb: rows.reduce((sum, event) => sum + event.mb, 0) };
  });
  function exportExamples() {
    // Only the public catalog and simulated results. Keep host fields,
    // preferences and real browser activity out of the downloaded example.
    const text = visible.map(event => JSON.stringify({
      app: event.id, version: event.version, source: apps.get(event.id)?.source,
      status: event.status, megabytes: event.mb,
    }) + "\n").join("");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/x-ndjson" }));
    link.download = "duo-requests.ndjson";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <>
    <Window.Toolbar><Window.Group>
      <SegmentedControl label={t("View")} value={tab} onChange={changeTab}
        options={tabs.map(value => ({ value, label: t(value) }))} />
    </Window.Group></Window.Toolbar>
    <Window.Content>
    <div className="pd-history-log">
    {tab === "Downloads" && <>
      <div className="pd-months">
        <div><small>{t("All time")}</small><strong>{size.format(total)}</strong><small>{t("%lld downloads", transfers.length)}</small></div>
        {months.map(month => <div key={month.name}>
          <small>{month.name}</small><strong>{month.mb ? size.format(month.mb) : "—"}</strong>
          <small>{t("%lld downloads", month.count)}</small>
        </div>)}
      </div>
      <div className="pd-history-filter">
        <span>{t("%lld apps", totals.length)}</span>
        <SegmentedControl label={t("Sort")} value={sort} onChange={setSort}
          options={["Size", "Downloads (sort order)", "Recent"].map(value => ({ value, label: t(value) }))} />
      </div>
      {totals.length ? <div className="pd-history-list" tabIndex={0}>
        {totals.map(([id, entry]) => {
          const app = apps.get(id)!;
          return <div className="pd-history-entry" key={id}>
            <img width={26} height={26} alt="" src={app.icon} />
            <span><strong>{app.name}</strong><small>{time.format(entry.at)}</small></span>
            <meter min={0} max={total} value={entry.mb} aria-label={app.name} />
            <span>{t("%lld downloads", entry.count)}</span>
            <span>{size.format(entry.mb)}</span>
          </div>;
        })}
      </div> : <div className="pd-history-empty"><Download />{t("network.empty")}</div>}
      <div className="pd-history-footer"><small>{t("network.hint")}</small></div>
    </>}
    {tab === "Requests" && <>
      <div className="pd-history-filter">
        <SearchField label={t("Search apps")} placeholder={t("Search apps")} clearLabel={t("Clear")} value={query} onChange={value => { selectApp(undefined); search(value); }} />
        <Picker label={t("Range")} value={range} onChange={setRange}
          options={(Object.keys(ranges) as (keyof typeof ranges)[]).map(value => ({ value, label: t(value) }))} />
        <button type="button" className="dg-button" aria-pressed={problems} onClick={() => onlyProblems(!problems)}>
          <ListFilter size={13} /> {t("Problems")}
        </button>
      </div>
      {visible.length ? <div className="pd-history-list" tabIndex={0}>
        {visible.map(event => {
          const app = apps.get(event.id)!;
          return <button key={event.requestID} type="button" className="pd-history-entry"
            title={t("Filter to this app")} onClick={() => { selectApp(event.id); search(app.name); }}>
            <img src={app.icon} width={22} height={22} alt="" />
            <span>{app.name}<small>{t(app.source)} · {time.format(event.at)}</small></span>
            <span>{event.version}</span>
            <span>{t(event.status === "Cancelled" ? "demo.cancelled" : event.status)}</span>
          </button>;
        })}
      </div> : <div className="pd-history-empty"><ListFilter />{t(requests.length ? "No requests match" : "Nothing recorded yet")}</div>}
      <div className="pd-history-footer">
        <small>{t("%lld requests", visible.length)}</small>
        <button type="button" className="dg-button" disabled={!visible.length} onClick={exportExamples}>{t("Export JSON")}</button>
        <button type="button" className="dg-button" disabled={!requests.length} onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          ask(true);
        }} aria-label={t("Discard every recorded event and total")} title={t("Discard every recorded event and total")}><Trash2 size={14} /></button>
      </div>
      <Alert title={t("Discard the recorded network history?")} open={confirm} onCancel={() => ask(false)} message={t("network.discard")}>
        <button type="button" className="dg-button" data-danger="" onClick={() => {
          list.clearRequests();
          selectApp(undefined);
          search("");
          onlyProblems(false);
          ask(false);
        }}>{t("Discard")}</button>
        <button type="button" className="dg-button" data-initial-focus="" onClick={() => ask(false)}>{t("Cancel")}</button>
      </Alert>
    </>}
    {tab === "Events" && (events.length ? <div className="pd-history-list" tabIndex={0}>
      {events.map((event, index) => <div className="pd-history-entry" key={index}>
        <span>{apps.get(event.id)?.name}<small>{time.format(event.at)}</small></span>
        <span>{event.version}</span>
        <span>{t(event.status === "Cancelled" ? "demo.cancelled" : event.status)}</span>
      </div>)}
    </div> : <div className="pd-history-empty"><Activity />{t("No automatic update activity yet.")}</div>)}
      <div className="pd-history-footer"><small>{t("demo.notice")}</small></div>
    </div>
    </Window.Content>
  </>;
}
