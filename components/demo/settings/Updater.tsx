import { AppWindow, Search } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { SearchField, SidebarList, SidebarToggle, type SidebarGroup } from "@duoupdater/glass/navigation";
import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/navigation.css";
import type { Translate } from "@/lib/demo";
import { matcher } from "../matcher";
import { General } from "./General";
import { pages, sampleApps, settings, type Entry, type Page } from "./catalog";
import type windowLabels from "./windowLabels.json";
import type { Preferences } from "./preferences";

function tile(page: Page) {
  const fill = ["general", "notifications", "folders", "github", "alcove", "xcode"].includes(page.id);
  return <span className="page-icon" style={{ backgroundColor: page.color }}>
    <page.icon size={15} fill={fill ? "currentColor" : "none"} strokeWidth={fill ? 1.8 : 2.3} aria-hidden="true" />
  </span>;
}

function entryLabel(entry: Entry, count: number, t: Translate) {
  return entry.version ? entry.label + " " + entry.version : t(entry.label, count);
}

function results(query: string, count: number, t: Translate, locale: string): SidebarGroup[] {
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
      const label = entryLabel(entry, count, t);
      const card = entry.card && t(entry.card);
      if (apps ? !matches(entry.label) : !matches(label) && (!card || !matches(card))) return [];
      const page = pages.find(page => page.id === entry.page)!;
      const detail = [t(page.label), card].filter(Boolean).join(" → ");
      return [{ id: "hit-" + entry.id, label, detail, icon: apps ? <AppWindow size={20} /> : tile(page) }];
    });
  }
  return [...groups,
    { id: "Settings", label: t("Settings"), items: hits(settings) },
    { id: "Apps", label: t("Apps"), items: hits(sampleApps, true) },
  ];
}

type Selection = { page: Page; hit?: Entry };
export function Updater({ open, sidebar, compact, showSidebar, prefs, change, brewInstalled, t, locale, labels }: {
  labels: typeof windowLabels.en;
  open: boolean;
  sidebar: boolean;
  compact: boolean;
  showSidebar: (show: boolean) => void;
  prefs: Preferences;
  change: (patch: Partial<Preferences>) => void;
  brewInstalled: boolean;
  t: Translate;
  locale: string;
}) {
  const [{ page, hit }, select] = useState<Selection>({ page: pages[0] });
  const [reveal, setReveal] = useState<{ id: string }>();
  const [query, search] = useState("");
  const count = prefs.concurrency;
  const tint = { "--pd-page-color": page.color } as CSSProperties;
  const groups = useMemo(() => results(query, count, t, locale), [query, count, t, locale]);
  const selected = query.trim() && hit ? "hit-" + hit.id : page.id;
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
            const result = id.startsWith("hit-") ? [...settings, ...sampleApps].find(entry => entry.id === id.slice(4)) : undefined;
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
        <div className="settings-page">
          <div className="page-intro">
            <h2>{t(page.label)}</h2>
            <p>{t(page.subtitle)}</p>
          </div>
          {page.id === "general"
            ? <General prefs={prefs} change={change} brewInstalled={brewInstalled} reveal={reveal} t={t} labels={labels} />
            : <>
              {hit && <div className="result-preview">{hit.card && <small>{t(hit.card)}</small>}{entryLabel(hit, count, t)}</div>}
              <p className="preview-note">{labels.preview}</p>
            </>}
        </div>
      </Window.Content>
    </Window.Main>
  </>;
}
