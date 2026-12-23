// Load only the active language into the demo. The menu snapshot and
// the pinned settings catalog have independent refresh scripts.
import appStrings from "@/content/app-strings.json";
import settingsStrings from "@/content/settings-strings.json";
import demoLabels from "@/components/demo/settings/demoLabels.json";
import demo from "@/content/demo-apps.json";
import type { LocaleID } from "@/i18n/locales";

export type Runtime = "electron" | "tauri" | "flutter" | "qt" | "native";

export interface DemoApp {
  bundleID: string;
  name: string;
  runtime: Runtime;
  runtimeNotes?: string[];
  source: string;
  installed: string;
  latest: string;
  /** Vendor-published ISO date, when available. The sync date is unrelated. */
  releaseDate?: string;
  /** A transient initial check failure. A retry restores the known result. */
  checkError?: string;
  /** One-shot simulated failures for the interactive tour. */
  example?: "interrupt" | "check";
  hasUpdate: boolean;
  icon: string;
}

export type ToolGroup = { name: string; updates: number };

export interface DemoData {
  selfVersion: string;
  syncedAt: string;
  apps: DemoApp[];
  /** Zero updates on an installed copy, or null for a demo without Homebrew. */
  homebrewUpdates: number | null;
  toolGroups: ToolGroup[];
}

/** A catalog entry: plain text, or one text per plural form. */
export type AppString = string | Partial<Record<Intl.LDMLPluralRule, string>>;
export type AppStrings = Record<string, AppString>;
export type Translate = (key: string, n?: number, s?: string) => string;

export function demoData(): DemoData {
  return demo as DemoData;
}

export function demoStrings(locale: LocaleID): AppStrings {
  return { ...appStrings[locale], ...settingsStrings[locale], ...demoLabels[locale] };
}
