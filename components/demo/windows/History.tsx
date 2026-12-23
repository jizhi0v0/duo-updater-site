import { useState } from "react";
import { Clock3, FileText } from "lucide-react";
import { Picker, SegmentedControl } from "@duoupdater/glass/forms";
import type { DemoData, Translate } from "@/lib/demo";
import type { Destination } from "../appActions";

export function ReleaseLog({ data, t, locale, show }: {
  data: DemoData; t: Translate; locale: string; show: (target: Destination) => void;
}) {
  const [mode, setMode] = useState("Timeline");
  const [filter, pick] = useState("all");
  const days = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
  const time = new Intl.DateTimeFormat(locale, { timeStyle: "short" });
  const shortDay = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
  // Vendor days are calendar dates. Only actual timestamps are converted
  // into local time or counted in the weekday and hour grid.
  const rows = data.apps.map(app => {
    const value = app.releaseDate ?? data.syncedAt;
    const exact = value.includes("T") && !!app.releaseDate;
    const date = new Date(exact ? value : value.slice(0, 10) + "T00:00:00");
    return { app, date, day: days.format(date), exact };
  }).sort((a, b) => b.date.valueOf() - a.date.valueOf());
  const filtered = rows.filter(row => filter === "all" || row.app.bundleID === filter);
  const exact = filtered.filter(row => row.exact);
  const patterns = mode === "Patterns";
  return <div className="pd-history-log">
    <div className="pd-release-header">
      <div><strong>{t("Release Log")}</strong>
        <small>{t("%lld versions", rows.length)} · {t("%lld apps", rows.length)}</small>
      </div>
      <SegmentedControl label={t("View")} value={mode} onChange={setMode}
        options={["Timeline", "Patterns"].map(value => ({ value, label: t(value) }))} />
    </div>
    <div className="pd-history-list" tabIndex={0} hidden={patterns}>
      {rows.map(({ app, date, day, exact }, index) => <div key={app.bundleID}>
        {day !== rows[index - 1]?.day && <h3>{day}</h3>}
        <button className="pd-history-entry" type="button" title={t("Show in Window")}
          onClick={() => show({ tab: "Apps", id: app.bundleID })}>
          <img src={app.icon} alt="" width={24} height={24} />
          <span><strong>{app.name}</strong> <span>{app.latest}</span><small>{t(app.source)}</small></span>
          <small title={!app.releaseDate ? t("Last checked") : undefined}>
            {exact ? time.format(date) : !app.releaseDate ? "≈ " + shortDay.format(date) : ""}
          </small>
        </button>
      </div>)}
      {!rows.length && <div className="pd-history-empty"><FileText />{t("No releases logged yet")}</div>}
    </div>
    <div className="pd-history-list" hidden={!patterns} tabIndex={0}>
      <div className="pd-history-filter">
        <Picker label={t("App")} value={filter} onChange={pick}
          options={[{ label: t("All apps"), value: "all" }, ...data.apps.map(app => ({
            value: app.bundleID, label: app.name,
          }))]} />
      </div>
      {!exact.length ? <div className="pd-history-empty">
        <Clock3 size={36} />
        {t("No exact release times recorded yet — the heatmap fills in as Sparkle/GitHub apps ship.")}
      </div> : <Weekdays dates={exact.map(row => row.date)} locale={locale} />}
      {filter !== "all" && <><h3>{t("Versions")}</h3>
        {filtered.map(({ app, day }) => <div key={app.bundleID} className="pd-history-entry">
          <strong>{app.latest}</strong><span>{!app.releaseDate && "≈ "}{day}</span>
        </div>)}
      </>}
    </div>
    <div className="pd-history-footer"><small>{t("demo.notice")}</small></div>
  </div>;
}

function Weekdays({ dates, locale }: { dates: Date[]; locale: string }) {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric" });
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const date of dates) grid[date.getDay()][date.getHours()]++;
  const peak = Math.max(...grid.flat());
  return <table className="pd-heatmap">
    <thead><tr><th />{[0, 6, 12, 18].map(hour => <th key={hour} colSpan={6}>
      {time.format(new Date(2026, 0, 4, hour))}
    </th>)}</tr></thead>
    <tbody>{grid.map((counts, day) => <tr key={day}>
      <th scope="row">{weekday.format(new Date(2026, 0, 4 + day))}</th>
      {counts.map((count, hour) => {
        const label = time.format(new Date(2026, 0, 4, hour)) + " · " + count;
        return <td key={hour} aria-label={label} title={label} style={{ opacity: .09 + .91 * count / peak }} />;
      })}
    </tr>)}</tbody>
  </table>;
}
