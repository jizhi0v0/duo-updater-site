import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Info, TriangleAlert } from "lucide-react";
import { Checkbox, FormGroup, FormRow, InfoButton, Picker, TextField } from "@duoupdater/glass/forms";
import { ActionMenu, Sheet, Popover } from "@duoupdater/glass/overlays";
import type { DemoApp, Translate } from "@/lib/demo";
import { matcher } from "../matcher";
import { modes, type Mode, type Preferences } from "./preferences";
import type { PageProps } from "./Updater";

const columns = [modes[1], modes[0], modes[2], "Manual Updates"] as const;
const reasons = {
  "Keep Up to Date": "May quit and reopen apps to install updates.",
  "Only When Not Running": "Waits until the app has quit.",
  Never: "Updates only when you choose.",
  "Manual Updates": "Requires a manual update action.",
};
const manual = (app: DemoApp) => app.source === "App Store";
// Suggested placements are part of the fictional library. A saved choice
// always wins and only Apply commits the board to the shared preferences.
function suggestion(app: DemoApp) {
  return app.name === "Maccy" || app.name === "Rectangle" ? modes[1] : modes[0];
}

function explanation(app: DemoApp, t: Translate, prefs: Preferences, draft?: Mode, edited = false) {
  const saved = prefs.modes[app.bundleID];
  const mode = manual(app) ? "Manual Updates" : draft ?? saved ?? modes[0];
  const source = edited ? "Your choice in this setup — not applied yet" : saved ? "Your saved choice" :
    draft === modes[1] ? "Suggested for this setup — not applied yet" : "Default setting — you haven’t chosen for this app";
  return <Popover label={t("Why this category?") + " — " + app.name} className="dg-info" trigger={<Info />}>
    <div className="pd-explanation">
      <strong><img src={app.icon} alt="" width={32} height={32} />{app.name}</strong>
      <div><b>{t(mode)}</b><small>{manual(app) ? app.source : t(source)}</small></div>
      <div>{t(reasons[mode])}</div>
      {!manual(app) && <details>
        <summary>{t("Details")}</summary>
        {mode === modes[1] && <p>{t("Allowing restarts does not guarantee uninterrupted work.")}</p>}
        <p>{t("Restart behavior hasn’t been verified for this setup.")}</p>
        <p>{t("For individual update attempts and delays, see Network → Events.")}</p>
      </details>}
    </div>
  </Popover>;
}

type Drag = { id: number; app: DemoApp; ids: string[]; x: number; y: number; target?: Mode };
function Board({ prefs, change, apps, locale, t, dismiss }: PageProps & { dismiss: () => void }) {
  const [filter, setFilter] = useState("");
  const [edits, setEdits] = useState<Preferences["modes"]>({});
  const [selected, select] = useState<string[]>([]);
  const anchor = useRef<string | undefined>(undefined);
  const [drag, setDrag] = useState<Drag>();
  const movedPointer = useRef(false);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const moved = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!moved.current) return;
    const tile = board.current?.querySelector<HTMLButtonElement>(`[data-app="${CSS.escape(moved.current)}"]`);
    tile?.focus({ preventScroll: true });
    tile?.scrollIntoView({ block: "nearest", inline: "nearest" });
    moved.current = undefined;
  }, [edits]);
  const matches = matcher(filter.trim(), locale);
  const placement = (app: DemoApp) => edits[app.bundleID] ?? prefs.modes[app.bundleID] ?? suggestion(app);
  function move(ids: string[], mode: Mode, id: string) {
    const changes = apps.filter(app => ids.includes(app.bundleID) && placement(app) !== mode);
    if (!changes.length) return;
    moved.current = id;
    setEdits(previous => ({ ...previous, ...Object.fromEntries(changes.map(app => [app.bundleID, mode])) }));
  }
  function apply() {
    const choices = { ...prefs.modes };
    for (const app of apps) if (!manual(app)) choices[app.bundleID] = placement(app);
    change({ modes: choices });
    dismiss();
  }
  function cancelDrag() {
    press.current = null;
    setDrag(undefined);
  }
  useEffect(() => {
    window.addEventListener("blur", cancelDrag);
    return () => window.removeEventListener("blur", cancelDrag);
  }, []);
  function targetAt(event: PointerEvent) {
    const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-mode]");
    return hit && board.current?.contains(hit) ? hit.dataset.mode as Mode : undefined;
  }
  function track(event: PointerEvent<HTMLButtonElement>, app: DemoApp, ids: string[]) {
    const start = press.current;
    if (!start || start.id !== event.pointerId) return;
    if (!drag && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 4) return;
    movedPointer.current = true;
    if (!drag) select(ids);
    const bounds = board.current!.getBoundingClientRect();
    setDrag({ id: start.id, app, ids, target: targetAt(event), x: event.clientX - bounds.left + board.current!.scrollLeft, y: event.clientY - bounds.top + board.current!.scrollTop });
  }
  return <form className="pd-board-form" onSubmit={event => { event.preventDefault(); apply(); }}
    onKeyDown={event => {
      if (drag && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancelDrag(); }
    }}>
    <p>{t("Drag apps between columns, or right-click to move them.")}</p>
    <TextField data-initial-focus="" label={t("Filter apps")} placeholder={t("Filter apps")}
      value={filter} onChange={event => { setFilter(event.target.value); select([]); anchor.current = undefined; }} />
    <div ref={board} className="pd-board">
      {columns.map(mode => {
        const rows = apps.filter(app => matches(app.name) && (manual(app) ? "Manual Updates" : placement(app)) === mode);
        return <section key={mode} data-mode={mode === "Manual Updates" ? undefined : mode}
          data-target={drag?.target === mode || undefined} onClick={event => {
            if (!(event.target as Element).closest("button, [role=menu], .dg-popover")) select([]);
          }}>
          <header><strong>{t(mode)} <span>{rows.length}</span></strong><small>{t(reasons[mode])}</small></header>
          <div className="pd-tiles" key={filter}>
            {!rows.length && <p>{t(filter.trim() || mode === "Manual Updates" ? "No matching apps" : "Drag apps here")}</p>}
            {rows.map(app => {
              const id = app.bundleID;
              const chosen = selected.includes(id);
              const ids = chosen ? selected : [id];
              const content = <><img src={app.icon} alt="" width={18} height={18} /><span>{app.name}</span></>;
              return <div key={id} className="pd-tile" data-selected={chosen || undefined}
                data-moving={drag?.ids.includes(id) || undefined}>
                {manual(app) ? <span>{content}</span> :
                  <ActionMenu contextOnly label={app.name} items={columns.flatMap(target =>
                    target === mode || target === "Manual Updates" ? [] : [{
                      label: t("Move to %@", undefined, t(target)), action: () => move(ids, target, id),
                    }])}>
                    {trigger => <button {...trigger} data-app={id} type="button" aria-pressed={chosen}
                      // Safari otherwise leaves keyboard focus on the dialog.
                      // Escape during a drag belongs to the tile, not the sheet.
                      onMouseDown={event => {
                        if (!event.button && !event.ctrlKey) {
                          event.preventDefault();
                          event.currentTarget.focus({ preventScroll: true });
                        }
                      }}
                      onPointerDown={event => {
                        movedPointer.current = false;
                        if (!event.isPrimary || event.button || event.ctrlKey || event.pointerType === "touch") return;
                        const { clientX: x, clientY: y, pointerId } = event;
                        press.current = { id: pointerId, x, y };
                        event.currentTarget.setPointerCapture(pointerId);
                      }}
                      onPointerMove={event => track(event, app, ids)}
                      onLostPointerCapture={cancelDrag} onPointerCancel={cancelDrag}
                      onPointerUp={event => {
                        if (press.current?.id !== event.pointerId) return;
                        const target = targetAt(event);
                        if (drag && target) move(drag.ids, target, id);
                        cancelDrag();
                      }}
                      onClick={event => {
                        if (event.ctrlKey || (event.detail && movedPointer.current)) return;
                        if (event.shiftKey) {
                          const start = rows.findIndex(row => row.bundleID === anchor.current);
                          if (start >= 0) {
                            const end = rows.indexOf(app);
                            const range = rows.slice(Math.min(start, end), Math.max(start, end) + 1);
                            select([...new Set([...selected, ...range.map(row => row.bundleID)])]);
                            return;
                          }
                        }
                        anchor.current = id;
                        select(event.metaKey ? chosen ? selected.filter(key => key !== id) : [...selected, id] : [id]);
                      }}>{content}</button>}
                  </ActionMenu>}
                {explanation(app, t, prefs, placement(app), !!edits[id])}
              </div>;
            })}
          </div>
        </section>;
      })}
      {drag && <span className="pd-floating" style={{ left: drag.x, top: drag.y }}>
        <img src={drag.app.icon} alt="" width={18} height={18} />{drag.app.name} {drag.ids.length > 1 && drag.ids.length}
      </span>}
    </div>
    <div className="dg-sheet-actions">
      <button className="dg-button" type="button" onClick={dismiss}>{t("Cancel")}</button>
      <button className="dg-button" data-primary="">{t("Apply")}</button>
    </div>
  </form>;
}

export function Automatic(props: PageProps) {
  const { prefs, change, apps, t, locale } = props;
  const [filter, setFilter] = useState("");
  const [open, show] = useState(false);
  const matches = matcher(filter.trim(), locale);
  const rows = apps.filter(app => matches(app.name) || matches("/Applications/" + app.name + ".app"))
    .sort((a, b) => Number(!!prefs.modes[b.bundleID]) - Number(!!prefs.modes[a.bundleID]) || a.name.localeCompare(b.name, locale));
  const dismiss = () => show(false);
  return <>
    <FormGroup footer={prefs.automaticUpdates && prefs.checkFrequency === "manual" && t("auto.manual")}>
      <FormRow data-setting="automaticUpdates">
        <Checkbox label={t("field.automaticUpdates")} checked={prefs.automaticUpdates}
          onChange={automaticUpdates => change({ automaticUpdates })} description={t("auto.detail")}
          accessory={<InfoButton label={t("More information")} text={t("auto.help")} />} />
      </FormRow>
      {prefs.automaticUpdates && !prefs.keepBackups && <FormRow className="pd-warning">
        <TriangleAlert size={14} /><span>{t("auto.backups")}</span>
        <button type="button" className="dg-button" onClick={() => change({ keepBackups: true })}>{t("Turn On Backups")}</button>
      </FormRow>}
      {prefs.automaticUpdates && <FormRow>
        <Checkbox label={t("Also update running apps you allow")} checked={prefs.runningApps} description={t("auto.running")}
          accessory={<InfoButton label={t("More information")} text={t("auto.runningHelp")} />}
          onChange={runningApps => {
            change({ runningApps });
            if (runningApps && !Object.values(prefs.modes).includes(modes[1])) show(true);
          }} />
      </FormRow>}
    </FormGroup>
    <div inert={!prefs.automaticUpdates} className="pd-auto">
      <FormGroup heading={t("Apps")}>
        <FormRow className="pd-pair">
          <TextField label={t("Filter apps")} placeholder={t("Filter apps")}
            value={filter} onChange={event => setFilter(event.target.value)} />
          <button className="dg-button" type="button" onClick={event => {
            event.currentTarget.focus({ preventScroll: true }); show(true);
          }}>{t("Choose with Suggestions…")}</button>
        </FormRow>
        {!rows.length && <FormRow>{t("No apps match.")}</FormRow>}
        {rows.map(app => {
          const id = app.bundleID;
          const mode = prefs.modes[id] ?? modes[0];
          return <FormRow className="pd-auto-row" key={id}>
            <img src={app.icon} alt="" width={20} height={20} />
            <div>{app.name}<small>{manual(app) ? t("Requires a manual update action.") :
              !prefs.runningApps && mode === modes[1] ? t("auto.paused") : "/Applications/" + app.name + ".app"}</small></div>
            {explanation(app, t, prefs)}
            <Picker label={t("Automatic updates for %@", undefined, app.name)} value={mode} disabled={manual(app)}
              options={modes.map(value => ({ value, label: t(value), disabled: value === modes[1] && !prefs.runningApps }))}
              onChange={value => change({ modes: { ...prefs.modes, [id]: value } })} />
          </FormRow>;
        })}
      </FormGroup>
    </div>
    <Sheet open={open} onCancel={dismiss} title={t("Choose apps that may be quit for an update")} width={1080} height={640}>
      <Board {...props} dismiss={dismiss} />
    </Sheet>
  </>;
}
