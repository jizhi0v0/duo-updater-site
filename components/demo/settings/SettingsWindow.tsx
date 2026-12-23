import { Settings } from "lucide-react";
import { DemoWindow, type WindowProps } from "../DemoWindow";
import { Updater, type PageProps, type SessionProps } from "./Updater";
import type { Page } from "./catalog";
import "./settings.css";

const size = { width: 680, height: 492, minWidth: 660, minHeight: 492, sidebarWidth: 212 };

export default function SettingsWindow({ frame, ...content }: SessionProps & {
  frame: WindowProps;
  brewInstalled: boolean;
  lastCheck: number | null;
  target?: { page: Page["id"] };
} & PageProps) {
  return <DemoWindow {...frame}
    locale={content.locale} title={content.t("Settings")} size={size}
    className="pd-settings" slotIndex={0} icon={<Settings size={21} />}>
    {window => <Updater {...content} {...window} />}
  </DemoWindow>;
}
