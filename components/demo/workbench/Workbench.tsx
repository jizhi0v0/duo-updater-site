import { useId, useLayoutEffect, useRef, useState } from "react";
import { AppWindow, ArrowUpDown, Grid2X2, Search, Server, Settings, SquareTerminal, Star, Undo2 } from "lucide-react";
import { SourceList, TabStrip, type SourceSection, type TabItem } from "@duoupdater/glass/collections";
import { SearchField, SidebarToggle } from "@duoupdater/glass/navigation";
import { ActionMenu } from "@duoupdater/glass/overlays";
import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/navigation.css";
import "@duoupdater/glass/collections.css";
import type { DemoApp, DemoData, Translate } from "@/lib/demo";
import { DemoWindow, type WindowContent, type WindowProps } from "../DemoWindow";
import { RuntimeGlyph } from "../RuntimeMark";
import { orderGroups } from "../SortMenu";
import type { Groups } from "../ToolGroups";
import { appActions, type ExampleOpener, type Destination } from "../appActions";
import { matcher } from "../matcher";
import type { Page } from "../settings/catalog";
import type { AppList } from "../useAppList";
import { ignored } from "../useDemoInstalls";
import { useDemoTimers } from "../useDemoTimers";
import { AppDetail, AppVersion } from "./AppDetail";
import { RemoteDetail, remotePackages, ToolDetail, ToolIcon, toolVersion } from "./Packages";
import "./workbench.css";

const size = { width: 900, height: 600, minWidth: 700, minHeight: 460, sidebarWidth: 280 };
type Tab = Destination["tab"] | "Remote";
type Props = {
  list: AppList;
  data: DemoData;
  t: Translate;
  locale: string;
  tools: Groups;
  target?: Destination;
  show: (target: Destination) => void;
  openExample: ExampleOpener;
  openSettings: (page?: Page["id"]) => void;
};

export default function Workbench({ frame, ...props }: Props & { frame: WindowProps }) {
  return <DemoWindow {...frame}
    size={size} split={{ min: 260, max: 340 }} title="DuoUpdater" locale={props.locale}
    className="pd-workbench" slotIndex={1} icon={<AppWindow size={21} />}>
    {window => <Content {...window} {...props} />}
  </DemoWindow>;
}

function Sort({ list, t }: { list: AppList; t: Translate }) {
  const items = orderGroups.flatMap(({ key, choices }) => choices.map(([value, label], index) => ({
    label: t(label), checked: list.order[key] === value, dividerBefore: !index && key === "group",
    action: () => list.setOrder(previous => ({ ...previous, [key]: value })),
  })));
  return <ActionMenu label={t("Sort")} items={items}>{trigger =>
    <button type="button" {...trigger} className="dg-tool" aria-label={t("Sort")} title={t("Sort")}>
      <ArrowUpDown size={16} />
    </button>}
  </ActionMenu>;
}

function Content({ list, data, tools, t, locale, target, show, openExample, openSettings,
  sidebar, compact, showSidebar, labels, open }: Props & WindowContent) {
  const { apps, prefs } = list;
  const [tab, switchTab] = useState<Tab>("Apps");
  const [query, search] = useState("");
  const [remoteQuery, searchRemote] = useState("");
  const [choices, remember] = useState<Partial<Record<Tab, string | null>>>({});
  const [searchChoices, rememberMatch] = useState<Partial<Record<Tab, string>>>({});
  const [held, hold] = useState<string>();
  const lastMove = useRef(-Infinity);
  const timers = useDemoTimers();
  function resetDetail() {
    timers.cancel("selection");
    hold(undefined);
  }
  // Apps, CLI and Restore share a search field. Remote has its own.
  // Changing one query leaves the other query's selection intact.
  function changeSearch(text: string, remote: boolean) {
    resetDetail();
    if (remote) {
      searchRemote(text);
      if (text.trim() !== remoteQuery.trim()) rememberMatch(previous => ({ ...previous, Remote: undefined }));
    } else {
      search(text);
      if (text.trim() !== query.trim()) rememberMatch(previous => ({ Remote: previous.Remote }));
    }
  }
  function selectMatch(id: string, page: Tab = tab) {
    rememberMatch(previous => ({ ...previous, [page]: id }));
  }
  function choose(id: string | null | undefined, page: Tab = tab) {
    remember(previous => ({ ...previous, [page]: id }));
  }
  const [closed, collapse] = useState<string[]>([]);
  const [continuous, setContinuous] = useState(false);
  const side = useRef<HTMLDivElement>(null);
  const focusSearch = useRef(false);
  const focusList = useRef(false);
  const [request, applied] = useState<Destination>();
  const panel = useId();
  const remote = tab === "Remote";
  const value = remote ? remoteQuery : query;
  const placeholder = t(remote ? "Search remote packages" : "Search apps");
  const { visible, byID, groups, searching } = list.sections(query, true);
  const matches = matcher(query.trim(), locale);
  const cli = tools.catalog.filter(tool => matches(tool.name) || matches(tool.group));
  const packages = remotePackages(prefs.hosts, matcher(remoteQuery.trim(), locale), t);
  const copies = prefs.backups.flatMap(copy => {
    const app = apps.find(item => item.bundleID === copy.id && item.installed !== copy.version);
    return app ? [{ app, copy }] : [];
  });
  const backups = copies.filter(({ app }) => matches(app.name) || query.includes(".") && matches(app.bundleID));
  const tabs: TabItem<Tab>[] = [
    { id: "Apps", label: t("Apps"), icon: <Grid2X2 size={13} />, count: visible.length, total: apps.length },
    { id: "CLI", label: t("CLI"), icon: <SquareTerminal size={14} />, count: cli.length, total: tools.catalog.length },
    { id: "Remote", label: t("Remote"), icon: <Server size={13} />, count: prefs.hosts.length },
    { id: "Restore", label: t("Restore"), icon: <Undo2 size={14} />, count: backups.length, total: copies.length },
  ];

  function rows(): SourceSection[] {
    if (tab === "Remote") return packages.groups;
    if (tab === "CLI") return [tools.brew, ...data.toolGroups].map(group => ({
      id: group.name, label: group.name,
      items: cli.filter(tool => tool.group === group.name).map(tool => ({
        id: tool.id, label: tool.name, icon: <ToolIcon group={tool.group} size={20} />,
        detail: toolVersion(tools, tool, t),
      })),
    }));
    if (tab === "Restore") return [{ id: "backups", items: backups.map(({ app, copy }) => ({
      id: app.bundleID, label: app.name, icon: <img src={app.icon} alt="" width={22} height={22} />,
      detail: app.installed + " → " + copy.version,
    })) }];
    return Array.from(groups, ([source, items]) => ({
      id: source, label: source ? t(source) : undefined,
      items: items.map(app => ({
        id: app.bundleID, label: app.name,
        icon: <img loading="lazy" src={app.icon} alt="" width={22} height={22} />,
        accessory: <>
          {searching && prefs.starred.includes(app.bundleID) && <Star size={11} fill="currentColor" />}
          {prefs.appRuntimeTags && <RuntimeGlyph runtime={app.runtime} size={11} />}
        </>,
        detail: byID?.has(app) ? app.bundleID : <AppVersion app={app} list={list} t={t} />,
        menu: appActions(app, list, t, show, openExample),
      })),
    }));
  }
  // A filter or a selected row can temporarily reveal a section. Neither
  // changes the disclosure preference the user chose for this tab.
  const filtering = !!value.trim();
  const history = filtering ? searchChoices : choices;
  const saved = history[tab];
  const choice = filtering ? saved ?? choices[tab] ?? undefined : saved;
  const sections = rows().map(group => ({
    ...group,
    expanded: filtering || !closed.includes(tab + ":" + group.id) || group.items.some(item => item.id === choice),
    summary: <small>{group.items.length}</small>,
  }));
  const ids = sections.flatMap(group => group.expanded ? group.items.map(item => item.id) : []);
  const selected = choice === null ? undefined : choice && ids.includes(choice) ? choice : ids[0];
  // Sorting and an unrelated update can reorder the rows. Keep the current
  // selection by ID, including when switching back from another tab.
  useLayoutEffect(() => {
    if (selected && selected !== saved) {
      if (filtering) selectMatch(selected);
      else remember(previous => ({ ...previous, [tab]: selected }));
    }
  }, [selected, saved, tab, filtering]);

  const displayed = held ?? selected;
  const app = apps.find(item => item.bundleID === displayed);
  const tool = cli.find(item => item.id === displayed);
  function toggleFocus() {
    side.current?.closest(".dg-frame")?.querySelector<HTMLElement>(".dg-sidebar-toggle")?.focus({ preventScroll: true });
  }
  function revealDetail() {
    if (!compact || !sidebar) return;
    toggleFocus();
    showSidebar(false);
  }
  useLayoutEffect(() => {
    if (!target) return;
    const { id, tab } = target;
    // Menu links can point to a filtered or collapsed section. Ignored apps
    // are only listed while searching, as in the native workbench.
    const app = apps.find(item => item.bundleID === id);
    applied(target);
    focusList.current = true;
    const filter = tab === "Apps" && app && ignored(prefs, app) ? id : "";
    changeSearch(filter, false);
    if (filter) selectMatch(id, tab);
    switchTab(tab);
    choose(tab === "CLI" ? tools.catalog.find(tool => tool.group === id)?.id : id, tab);
    revealDetail();
  }, [target]);

  useLayoutEffect(() => {
    if (sidebar && focusSearch.current) side.current?.querySelector("input")?.focus({ preventScroll: true });
    focusSearch.current = false;
  }, [sidebar]);
  useLayoutEffect(() => {
    if (target && request !== target) return;
    if (!sidebar || !open) {
      focusList.current = false;
      return;
    }
    const tree = side.current?.querySelector<HTMLElement>(".dg-sources");
    if (!tree) return;
    const row = tree.querySelector<HTMLElement>('button[aria-selected="true"]');
    if (focusList.current) {
      row?.focus({ preventScroll: true });
      focusList.current = false;
    }
    if (!row) { tree.scrollTop = 0; return; }
    const box = row.getBoundingClientRect();
    const bounds = tree.getBoundingClientRect();
    if (box.top < bounds.top + 24 || box.bottom > bounds.bottom) {
      tree.scrollTop += box.top - bounds.top - (bounds.height - box.height) / 2;
    }
  }, [tab, value, selected, sidebar, open, list.order, prefs.starred, target, request]);

  const emptyLabel = value.trim() ? t("noResults", undefined, value.trim()) :
    t(tab === "Restore" ? "Nothing to restore yet" : remote ? "page.remoteHosts" : "No apps yet");
  return <>
    <Window.Sidebar inert={!sidebar} aria-hidden={!sidebar}>
      <span data-grip="move" />
      <div className="dg-source" ref={side} onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented && !event.nativeEvent.isComposing) revealDetail();
      }}>
        <TabStrip label="DuoUpdater" value={tab} items={tabs.filter(item => item.id !== "CLI" || tools.catalog.length)
          .map(item => ({ ...item, controls: panel }))} onChange={next => {
          switchTab(next);
          resetDetail();
          // Carry a matching app on the first visit. A missing backup
          // must not displace the previous unfiltered selection.
          if (!selected || history[next] !== undefined) return;
          if ((tab === "Apps" && next === "Restore" && backups.some(({ app }) => app.bundleID === selected)) ||
            (tab === "Restore" && next === "Apps" && visible.some(app => app.bundleID === selected))) {
            if (filtering) selectMatch(selected, next);
            else choose(selected, next);
          }
        }} />
        <SearchField label={placeholder} placeholder={placeholder} clearLabel={t("Clear")} value={value}
          onChange={text => changeSearch(text, remote)} />
        <div id={panel} role="tabpanel" aria-label={t(tab)} className="wb-sources">
          <SourceList label={t(tab)} sections={sections} selected={selected}
            onSelect={(id, action) => {
              resetDetail();
              if (filtering) selectMatch(id);
              else choose(id);
              if (displayed && displayed !== id) {
                // WorkbenchWindowView defers the expensive detail while
                // scrubbing. A direct menu link or tab change cancels this.
                const now = performance.now();
                hold(displayed);
                timers.start("selection", now - lastMove.current < 500 ? 400 : 120, () => hold(undefined));
                lastMove.current = now;
              }
              if (action === "activate") revealDetail();
            }}
            onToggle={filtering ? undefined : id => {
              const key = tab + ":" + id;
              const group = sections.find(group => group.id === id);
              if (!group?.expanded) collapse(closed.filter(item => item !== key));
              else {
                if (group.items.some(row => row.id === selected)) {
                  resetDetail();
                  choose(null);
                }
                if (!closed.includes(key)) collapse([...closed, key]);
              }
            }}
            empty={<div className="dg-empty"><Search size={28} /><strong>{emptyLabel}</strong>
              {tab === "Apps" && prefs.ignored.some(rule => apps.some(app => app.bundleID === rule.id)) &&
                t("Ignored apps are managed in Settings › Ignored apps.")}
            </div>} />
        </div>
      </div>
    </Window.Sidebar>
    <SidebarToggle expanded={sidebar} label={sidebar ? labels.hide : labels.show} onChange={visible => {
      focusSearch.current = visible;
      showSidebar(visible);
    }} />
    <Window.Main inert={compact && sidebar}>
      <Window.Toolbar><span>DuoUpdater</span>
        <Window.Group>
          {tab === "Apps" && <Sort list={list} t={t} />}
          <button type="button" className="dg-tool" aria-label={t("Settings")} title={t("Settings")}
            onClick={() => openSettings()}><Settings size={17} /></button>
        </Window.Group>
      </Window.Toolbar>
      <Window.Content inert={!!held} aria-busy={!!held}>
        {remote ? <RemoteDetail checks={list.remote} apps={apps} prefs={prefs} change={list.change} locale={locale} selected={packages.packages.find(item => item.id === displayed)}
          manage={() => openSettings("remoteHosts")} t={t} />
          : tool ? <ToolDetail tool={tool} tools={tools} t={t} runtime={prefs.cliRuntimeTags} />
          : app ? <AppDetail key={tab + app.bundleID} app={app} list={list} t={t} restoring={tab === "Restore"} request={request}
            original={data.apps.find(item => item.bundleID === displayed)!} openExample={app => openExample(app, "Open page")}
            continuous={continuous} setContinuous={setContinuous} />
          : <div className="wb-empty">
            {tab === "Restore" ? <Undo2 size={44} /> : <Grid2X2 size={44} />}
            {tab === "Apps" ? <><strong>{t("Select an app")}</strong><p>{t("Pick an app to read its changelog.")}</p></>
              : <strong>{emptyLabel}</strong>}
            {tab === "Restore" && <button type="button" className="dg-button" onClick={() => openSettings("backups")}>{t("Backups")}</button>}
          </div>}
      </Window.Content>
    </Window.Main>
    {!compact && sidebar && <span className="wb-divider" data-grip="divider" />}
  </>;
}
