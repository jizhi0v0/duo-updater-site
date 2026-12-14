// The home page's live popover reads two files that `npm run sync -- --demo` writes from
// the real product (scripts/sync-demo.mjs): the apps it lists, and the app's own
// words for everything it shows. Imported on the server only; a page passes its
// one language down, not all eleven.
import appStrings from "@/content/app-strings.json";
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
  hasUpdate: boolean;
  icon: string;
}

export type ToolGroup = { name: string; updates: number };

export interface DemoData {
  selfVersion: string;
  apps: DemoApp[];
  homebrewUpdates: number;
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
  return (appStrings as Record<string, AppStrings>)[locale];
}
