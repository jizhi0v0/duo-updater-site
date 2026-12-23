import { AppWindow, Search } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { InfoButton } from "@duoupdater/glass/forms";
import { SearchField, SidebarList, SidebarToggle, type SidebarGroup } from "@duoupdater/glass/navigation";
import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/navigation.css";
import type { DemoApp, Translate } from "@/lib/demo";
import { matcher } from "../matcher";
import { Automatic } from "./Automatic";
import { Backups } from "./Backups";
import { GitHub, Alcove } from "./Accounts";
import { Folders, Notifications, Updates } from "./Applications";
import { Diagnostics, Ignored } from "./Library";
import { RemoteHosts } from "./RemoteHosts";
import { Storage } from "./Storage";
import { Xcode } from "./Xcode";
import type { useXcodeDownload } from "./useXcodeDownload";
import type { Transfer } from "../useDemoInstalls";
import { General } from "./General";
import { pages, libraryEntries, settings, type Entry, type Page } from "./catalog";
import type windowLabels from "./windowLabels.json";
import type { Preferences, PreferenceChange } from "./preferences";

function tile(page: Page) {
  const fill = ["general", "notifications", "folders", "github", "alcove", "xcode"].includes(page.id);
  return <span className="page-icon" style={{ backgroundColor: page.color }}>
    <page.icon size={15} fill={fill ? "currentColor" : "none"} strokeWidth={fill ? 1.8 : 2.3} aria-hidden="true" />
  </span>;
}

function results(query: string, count: number, t: Translate, locale: string, entries: Entry[]): SidebarGroup[] {
  const needle = query.trim();
  const matches = matcher(needle, locale);
  const groups = ["App", "Accounts", "Library"].map(group => ({
    id: group, label: t(group),
    items: pages.filter(page => {
      if (page.group !== group) return false;
      if (!needle) return true;
      const keywords = page.keywords ? t(page.keywords).split(/[,，、]/u).map(word => word.trim()) : [];
      return [t(page.label), t(page.subtitle), ...page.aliases, ...keywords].some(word => matches(word));
    }).map(page => ({ id: page.id, label: t(page.label), icon: tile(page) })),
  }));
  if (!needle) return groups;
  function hits(entries: Entry[], apps = false) {
    return entries.flatMap(entry => {
      const label = apps ? [entry.label, entry.version].filter(Boolean).join(" ") : t(entry.label, count);
      const card = entry.card && t(entry.card);
      if (apps ? !matches(entry.label) : !matches(label) && (!card || !matches(card))) return [];
      const page = pages.find(page => page.id === entry.page)!;
      const detail = [t(page.label), card].filter(Boolean).join(" → ");
      return [{ id: "hit-" + entry.id, label, detail, icon: apps ? <AppWindow size={20} /> : tile(page) }];
    });
  }
  return [...groups,
    { id: "Settings", label: t("Settings"), items: hits(settings) },
    { id: "Apps", label: t("Apps"), items: hits(entries, true) },
  ];
}

type Selection = { page: Page; hit?: Entry };
export type PageProps = {
  prefs: Preferences;
  change: (patch: PreferenceChange) => void;
  apps: DemoApp[];
  t: Translate;
  locale: string;
};

export type SessionProps = {
  download: ReturnType<typeof useXcodeDownload>;
  failures: Transfer[];
  report: (event: Transfer) => void;
  relaunch: () => void;
};

export function Updater({ download, failures, report, relaunch, open, target, apps, sidebar, compact, showSidebar, prefs, change, brewInstalled, t, locale, labels, lastCheck }: {
  labels: typeof windowLabels.en;
  target?: { page: Page["id"] };
  open: boolean;
  sidebar: boolean;
  compact: boolean;
  showSidebar: (show: boolean) => void;
  brewInstalled: boolean;
  lastCheck: number | null;
} & PageProps & SessionProps) {
  const [{ page, hit }, select] = useState<Selection>({ page: pages[0] });
  const [reveal, setReveal] = useState<{ id: string }>();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reveal) return;
    const row = root.current?.querySelector<HTMLElement>(`[data-setting="${CSS.escape(reveal.id)}"]`);
    if (!row) return;
    const body = row.closest<HTMLElement>(".dg-body")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = window.setTimeout(() => {
      const offset = row.getBoundingClientRect().top - body.getBoundingClientRect().top;
      const toolbar = body.previousElementSibling!.clientHeight;
      body.scrollBy({ top: offset + (row.offsetHeight - body.clientHeight - toolbar) / 2, behavior: reduced ? "instant" : "smooth" });
      row.dataset.revealed = "";
    }, reduced ? 0 : 300);
    const hide = window.setTimeout(() => delete row.dataset.revealed, 2300);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
      if (row.hasAttribute("data-revealed")) {
        body.scrollTo({ top: body.scrollTop, behavior: "instant" });
      }
      delete row.dataset.revealed;
    };
  }, [reveal]);

  const props = { prefs, change, apps, t, locale };
  const [query, search] = useState("");
  const entries = useMemo(() => libraryEntries(prefs).sort((a, b) => a.label.localeCompare(b.label, locale)),
    [prefs.ignored, prefs.skipped, locale]);
  function navigate(id: Page["id"]) {
    search("");
    select({ page: pages.find(page => page.id === id)! });
    setReveal(undefined);
    focusToggle();
  }
  useLayoutEffect(() => {
    if (!target) return;
    navigate(target.page);
    if (compact) showSidebar(false);
  }, [target]);
  const count = prefs.concurrency;
  const tint = { "--pd-page-color": page.color } as CSSProperties;
  const groups = useMemo(() => results(query, count, t, locale, entries), [query, count, t, locale, entries]);
  const selected = query.trim() && hit && groups.some(g => g.items.some(i => i.id === "hit-" + hit.id)) ? "hit-" + hit.id : page.id;
  const side = useRef<HTMLDivElement>(null);
  const focusSearch = useRef(false);
  function focusToggle() {
    side.current?.closest(".dg-frame")?.querySelector<HTMLButtonElement>(".dg-sidebar-toggle")?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) setReveal(undefined);
  }, [open]);
  useLayoutEffect(() => {
    // Only the user's toggle should move focus. A resize can expose this
    // sidebar behind the menu while its own search field is active.
    if (sidebar && focusSearch.current) side.current?.querySelector("input")?.focus({ preventScroll: true });
    focusSearch.current = false;
  }, [sidebar]);
  useLayoutEffect(() => {
    const list = side.current?.querySelector(".dg-list");
    if (list) list.scrollTop = 0;
  }, [query]);

  return <>
    <Window.Sidebar style={tint} inert={!sidebar} aria-hidden={!sidebar}>
      <span data-grip="move" />
      <div className="dg-source" ref={side} onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          focusToggle();
          if (compact) showSidebar(false);
        }
      }}>
        <SearchField label={t("Search")} placeholder={t("Search")} clearLabel={t("Clear")} value={query} onChange={search} />
        <SidebarList label={t("Settings")} groups={groups} selected={selected}
          empty={<><Search size={28} /><strong>{t("noResults", undefined, query.trim())}</strong>{t("noResultsHint")}</>}
          onSelect={(id, action) => {
            const result = id.startsWith("hit-") ? [...settings, ...entries].find(entry => entry.id === id.slice(4)) : undefined;
            select({ page: pages.find(page => page.id === (result?.page ?? id))!, hit: result });
            setReveal(result && { id: result.id });
            if (compact && action === "activate") {
              focusToggle();
              showSidebar(false);
            }
          }} />
      </div>
    </Window.Sidebar>
    <SidebarToggle expanded={sidebar} label={sidebar ? labels.hide : labels.show} onChange={show => {
      focusSearch.current = show;
      showSidebar(show);
    }} />
    <Window.Main style={tint} inert={compact && sidebar}>
      <Window.Toolbar><span>{t(page.label)}</span></Window.Toolbar>
      <Window.Content key={page.id}>
        <div className="settings-page" tabIndex={-1} ref={root}>
          <div className="page-intro">
            <h2>{t(page.label)}
              {page.id === "remoteHosts" && <><span className="pd-channel-tag">{t("Beta")}</span>
                <InfoButton label={t("More information")} text={t("remote.help")} /></>}
            </h2>
            <p>{t(page.subtitle)}</p>
          </div>
          {page.id === "general" && <General prefs={prefs} change={change} brewInstalled={brewInstalled} t={t} labels={labels} />}
          {page.id === "automaticUpdates" && <Automatic {...props} />}
          {page.id === "notifications" && <Notifications {...props} />}
          {page.id === "backups" && <Backups {...props} />}
          {page.id === "storage" && <Storage {...props} manage={() => navigate("backups")} />}
          {page.id === "folders" && <Folders {...props} />}
          {page.id === "updates" && <Updates {...props} />}
          {page.id === "github" && <GitHub {...props} />}
          {page.id === "alcove" && <Alcove {...props} />}
          {page.id === "xcode" && <Xcode {...props} task={download} />}
          {page.id === "remoteHosts" && <RemoteHosts {...props} />}
          {page.id === "ignored" && <Ignored {...props} />}
          {page.id === "diagnostics" && <Diagnostics {...props} failures={failures} report={report} lastCheck={lastCheck} relaunch={relaunch} />}
        </div>
      </Window.Content>
    </Window.Main>
  </>;
}
