import { useRef, useState } from "react";
import { Activity, FileText, History, Sparkles } from "lucide-react";
import { Window } from "@duoupdater/glass/window";
import "@duoupdater/glass/navigation.css";
import "@duoupdater/glass/collections.css";
import type { ReleaseHistory } from "@/lib/changelog";
import type { DemoData, Translate } from "@/lib/demo";
import { DemoWindow, type WindowProps } from "../DemoWindow";
import type { UtilityID } from "../desktop-types";
import type { Destination } from "../appActions";
import type { AppList } from "../useAppList";
import type { Transfer } from "../useDemoInstalls";
import { ReleaseLog } from "./History";
import { Network } from "./Network";
import { WhatsNew } from "./WhatsNew";
import "./windows.css";
import "./whats-new.css";

const sizes = {
  changes: { width: 960, height: 680, minWidth: 720, minHeight: 480, title: "What's New", icon: Sparkles, slot: 2 },
  releases: { width: 520, height: 620, minWidth: 460, minHeight: 420, title: "Release Log", icon: History, slot: 3 },
  network: { width: 1000, height: 780, minWidth: 640, minHeight: 480, title: "Network", icon: Activity, slot: 4 },
  report: { width: 600, height: 480, minWidth: 520, minHeight: 420, title: "Report a Problem", icon: FileText, slot: 5 },
};

export default function UtilityWindow({ frame, kind, data, list, t, locale, releases, report, show }: {
  frame: WindowProps;
  kind: UtilityID;
  data: DemoData;
  list: AppList;
  t: Translate;
  locale: string;
  releases: ReleaseHistory | null;
  report?: { event: Transfer; revision: number };
  show: (target: Destination) => void;
}) {
  const { title, icon: Icon, slot, ...size } = sizes[kind];
  return <DemoWindow {...frame} locale={locale} title={t(title)} size={{ ...size, sidebarWidth: 0 }}
    className={"pd-utility pd-" + kind} slotIndex={slot} icon={<Icon size={21} />}>
    {() => <Window.Main>
      {kind === "network" ? <Network list={list} t={t} locale={locale} /> : <>
        <Window.Toolbar><span>{t(title)}</span></Window.Toolbar>
        <Window.Content>
          {kind === "changes" && (releases
            ? <WhatsNew key={releases.changelog} releases={releases} open={frame.state === "open"} active={frame.active} t={t} />
            : <div className="pd-history-empty">{t("No release notes")}</div>)}
          {kind === "releases" && <ReleaseLog data={data} t={t} locale={locale} show={show} />}
          {kind === "report" && report && <Report key={report.revision} data={data} failure={report.event} t={t}
            close={() => frame.dismiss("closed")} />}
        </Window.Content>
      </>}
    </Window.Main>}
  </DemoWindow>;
}

function Report({ data, failure, t, close }: { data: DemoData; failure: Transfer; t: Translate; close: () => void }) {
  const app = data.apps.find(app => app.bundleID === failure.id)!;
  const text = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  // This draft contains only the catalog example. It is discarded when
  // closed and never opens an issue, mail client or external destination.
  return <div className="pd-report-body">
    <strong>{t("Report a failed update")}</strong>
    <small>{t("demo.notice")}</small>
    <textarea aria-label={t("Report a failed update")} ref={text} spellCheck={false} onChange={() => setMessage("")}
      defaultValue={["DuoUpdater " + data.selfVersion, app.name + " · " + app.source, app.installed + " → " + failure.version, t("Last update failed")].join("\n")} />
    <div className="pd-history-footer">
      <small role="status">{message}</small>
      <button type="button" className="dg-button" onClick={close}>{t("Cancel")}</button>
      <button type="button" className="dg-button" data-primary="" onClick={async () => {
        const field = text.current!;
        const draft = field.value;
        try {
          await navigator.clipboard.writeText(draft);
          if (field.value === draft) setMessage(t("Copied"));
        } catch {
          if (!field.isConnected || field.closest("[inert]")) return;
          field.select();
          setMessage(t("demo.copy"));
        }
      }}>{t("Copy Report")}</button>
    </div>
  </div>;
}
