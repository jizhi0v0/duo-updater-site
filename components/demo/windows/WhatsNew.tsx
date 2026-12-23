import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, CircleCheck, Copy } from "lucide-react";
import { DetailPane } from "@duoupdater/glass/collections";
import { SidebarList } from "@duoupdater/glass/navigation";
import type { ReleaseEntry, ReleaseHistory, ReleaseSummary } from "@/lib/changelog";
import type { Translate } from "@/lib/demo";
import { useDemoTimers } from "../useDemoTimers";

// Only the installed release travels with the homepage. Choosing another
// version loads one local archive, shared across selections and reopens.
export const WhatsNew = memo(function WhatsNew({ releases, open, active, t }: {
  releases: ReleaseHistory; open: boolean; active: boolean; t: Translate;
}) {
  const { current, versions, changelog } = releases;
  const [choice, choose] = useState(current.version);
  const [archive, setArchive] = useState<Map<string, ReleaseEntry> | null>();
  const installed = choice === current.version;
  const selected = versions.find(entry => entry.version === choice) ?? current;
  const entry = installed ? current : archive?.get(choice);

  useEffect(() => {
    if (!open || installed || archive !== undefined) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch(changelog + "/notes.json", { signal, cache: "no-cache" });
        if (!response.ok) throw new Error(response.statusText);
        const items: ReleaseEntry[] = await response.json();
        if (!signal.aborted) setArchive(new Map(items.map(item => [item.version, item])));
      } catch {
        if (!signal.aborted) setArchive(null);
      }
    }
    void load();
    return () => controller.abort();
  }, [open, installed, archive, changelog]);

  const running = t("The version you're running");
  return <div className="pd-notes-layout">
    <div className="pd-release-sidebar">
      <h3>{t("Releases")}</h3>
      <SidebarList label={t("Releases")} selected={choice} onSelect={choose}
        groups={[{ id: "versions", label: t("Releases"), items: versions.map(({ version, date }) => ({
          id: version, label: version, detail: date,
          icon: version === current.version
            ? <span role="img" className="pd-running-version" title={running} aria-label={running} />
            : undefined,
        })) }]} />
    </div>
    <ReleaseNotes key={choice} selected={selected} installed={installed} entry={entry} active={active}
      permalink={changelog + "#" + selected.version}
      loading={archive === undefined} retry={() => setArchive(undefined)} t={t} />
  </div>;
});

// Key the reading pane by version so switching rows resets its scroll
// position and copy feedback without remounting the focused sidebar.
function ReleaseNotes({ selected, installed, entry, active, permalink, loading, retry, t }: {
  selected: ReleaseSummary; installed: boolean; entry?: ReleaseEntry;
  active: boolean; permalink: string; loading: boolean; retry: () => void; t: Translate;
}) {
  const [feedback, setFeedback] = useState<{ label: "Copied" | "demo.copy" }>();
  const status = feedback?.label;
  const button = useRef<HTMLButtonElement>(null);
  const manual = useRef<HTMLTextAreaElement>(null);
  const copyRequest = useRef(0);
  const timers = useDemoTimers();
  const copyLabel = t("Copy the %@ release notes", undefined, selected.version);
  // Closing or minimizing keeps the pane mounted. A clipboard result belongs
  // only to the activation in which the user requested it.
  useLayoutEffect(() => {
    if (!active) setFeedback(undefined);
    return () => { copyRequest.current++; };
  }, [active]);
  useLayoutEffect(() => {
    // A permission prompt may finish after the user has already moved on.
    if (feedback?.label === "demo.copy" && document.hasFocus() && document.activeElement === button.current &&
      document.getSelection()?.isCollapsed !== false) {
      manual.current?.focus({ preventScroll: true });
    }
  }, [feedback]);

  async function copy() {
    if (!entry || !active) return;
    // Safari does not focus buttons on a pointer click.
    button.current?.focus({ preventScroll: true });
    const request = ++copyRequest.current;
    let result: "Copied" | "demo.copy";
    try {
      await navigator.clipboard.writeText(entry.copyText);
      result = "Copied";
    } catch {
      result = "demo.copy";
    }
    if (request !== copyRequest.current) return;
    // Each attempt gets a fresh focus decision even after two denials in a row.
    setFeedback({ label: result });
    timers.cancel("copy");
    if (result === "Copied") timers.start("copy", 1500, () => setFeedback(undefined));
  }

  const header = <div className="pd-note-title">
    <div>
      <h2>{selected.version}</h2>
      <div className="pd-note-meta">
        {selected.date && <time dateTime={selected.date}>{selected.date}</time>}
        {installed && <small title={t("The version you're running")}><CircleCheck size={12} />{t("Installed")}</small>}
      </div>
    </div>
    {entry && <button ref={button} type="button" onClick={copy} aria-label={copyLabel} title={copyLabel}>
      {status === "Copied" ? <Check size={16} /> : <Copy size={16} />}
    </button>}
    <span role="status" className={status === "demo.copy" ? "pd-note-manual" : "copy-status"}>
      {status && t(status)}
    </span>
    {status === "demo.copy" && entry && <textarea ref={manual} readOnly rows={3} aria-label={copyLabel}
      lang={entry.lang} value={entry.copyText} onFocus={event => event.currentTarget.select()}
      onBlur={() => setFeedback(undefined)} onKeyDown={event => {
        if (event.key === "Escape") {
          event.preventDefault();
          button.current?.focus({ preventScroll: true });
        }
      }} />}
  </div>;

  return <article className="pd-release-notes">
    <DetailPane label={t("What's New")} header={header}>
      {entry ? <div className="pd-note-body" lang={entry.lang}
        dangerouslySetInnerHTML={{ __html: entry.html }} /> :
        <div className="pd-history-empty">
          <span role="status">{loading ? t("Loading versions…") : t("Couldn't load the release notes")}</span>
          {!loading && <button type="button" className="dg-button" onClick={event => {
            event.currentTarget.closest<HTMLElement>(".dg-detail-content")?.focus({ preventScroll: true });
            retry();
          }}>{t("Retry")}</button>}
          {!loading && <a href={permalink}>{t("Changelog")}</a>}
        </div>}
    </DetailPane>
  </article>;
}
