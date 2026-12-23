/*! settings labels and descriptions adapted from DuoUpdater 0.5.50.
MIT License

Copyright (c) 2026 jizhi0v0

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import {
  Bell, CircleArrowDown, EyeOff, Folder, Hammer, HardDrive, History, KeyRound,
  RefreshCw, Server, Settings, Sparkles, Stethoscope,
} from "lucide-react";

export const pages = [
  {
    id: "general", group: "App", label: "page.general", icon: Settings, color: "#8e8e93",
    subtitle: "subtitle.general",
    keywords: "keywords.general",
    aliases: ["launch", "login", "frequency", "relaunch", "restart", "concurrency", "app store", "mas", "self-updating", "vendor"],
  },
  {
    id: "automaticUpdates", group: "App", label: "page.automaticUpdates", icon: CircleArrowDown, color: "#00b9aa",
    subtitle: "subtitle.automaticUpdates",
    keywords: "keywords.automaticUpdates",
    aliases: ["automatic", "auto-update", "unattended", "running", "idle", "quit", "allow", "never", "exclude"],
  },
  {
    id: "notifications", group: "App", label: "page.notifications", icon: Bell, color: "#ff3b30",
    subtitle: "subtitle.notifications",
    keywords: "keywords.notifications",
    aliases: ["notify", "notification", "banner", "alert", "badge", "dock", "menu bar", "command-line tools", "cli", "homebrew", "brew"],
  },
  {
    id: "backups", group: "App", label: "page.backups", icon: History, color: "#5856d6",
    subtitle: "subtitle.backups",
    keywords: "keywords.backups",
    aliases: ["backup", "rollback", "roll back", "undo", "restore", "previous version", "external disk", "drive", "nas", "archive", "storage", "space"],
  },
  {
    id: "storage", group: "App", label: "page.storage", icon: HardDrive, color: "#a2845e",
    subtitle: "subtitle.storage",
    keywords: "keywords.storage",
    aliases: ["disk", "space", "cache", "clear", "size", "folder", "files", "data", "uninstall", "zap"],
  },
  {
    id: "folders", group: "App", label: "page.folders", icon: Folder, color: "#007aff",
    subtitle: "subtitle.folders",
    keywords: "keywords.folders",
    aliases: ["scan", "locations", "applications", "path", "directory"],
  },
  {
    id: "updates", group: "App", label: "page.updates", icon: RefreshCw, color: "#34c759",
    subtitle: "subtitle.updates",
    keywords: "keywords.updates",
    aliases: ["version", "sparkle", "about", "self"],
  },
  {
    id: "github", group: "Accounts", label: "page.github", icon: KeyRound, color: "#af52de",
    subtitle: "subtitle.github",
    keywords: "keywords.github",
    aliases: ["token", "personal access token", "pat", "gh", "cli", "rate limit"],
  },
  {
    id: "alcove", group: "Accounts", label: "page.alcove", icon: Sparkles, color: "#ff2d55",
    subtitle: "subtitle.alcove",
    keywords: "keywords.alcove",
    aliases: ["license", "key", "instance", "activation"],
  },
  {
    id: "xcode", group: "Accounts", label: "page.xcode", icon: Hammer, color: "#00b3d3",
    subtitle: "subtitle.xcode",
    keywords: "keywords.xcode",
    aliases: ["beta", "release candidate", "rc", "developer", "sign in", "apple id", "2fa", "session", "cookie"],
  },
  {
    id: "remoteHosts", group: "Accounts", label: "page.remoteHosts", icon: Server, color: "#5856d6",
    subtitle: "subtitle.remoteHosts",
    keywords: null,
    aliases: ["remote", "hosts", "ssh", "server", "linux", "apt", "dnf", "dnf5"],
  },
  {
    id: "ignored", group: "Library", label: "page.ignored", icon: EyeOff, color: "#ff9500",
    subtitle: "subtitle.ignored",
    keywords: "keywords.ignored",
    aliases: ["hidden", "skip", "skipped", "versions", "unignore"],
  },
  {
    id: "diagnostics", group: "Library", label: "page.diagnostics", icon: Stethoscope, color: "#30b0c7",
    subtitle: "subtitle.diagnostics",
    keywords: "keywords.diagnostics",
    aliases: ["permissions", "app management", "helper", "recipe", "health", "relaunch", "setup"],
  },
] as const;

export type Page = typeof pages[number];
export type Entry = { id: string; label: string; page: Page["id"]; card?: string; version?: string };

export const settings: Entry[] = [
  { id: "launchAtLogin", page: "general", label: "field.launchAtLogin" },
  { id: "checkFrequency", page: "general", label: "field.checkFrequency" },
  { id: "animateMenuBarIcon", page: "general", label: "field.animateMenuBarIcon" },
  { id: "hideDockIcon", page: "general", label: "field.hideDockIcon" },
  { id: "appRuntimeTags", page: "general", label: "field.appRuntimeTags" },
  { id: "cliRuntimeTags", page: "general", label: "field.cliRuntimeTags" },
  { id: "autoRelaunch", page: "general", label: "field.autoRelaunch", card: "card.AfterAnUpdate" },
  { id: "concurrency", page: "general", label: "field.concurrency" },
  { id: "appStoreUpdates", page: "general", label: "field.appStoreUpdates", card: "card.InstallRouting" },
  { id: "selfUpdatingApps", page: "general", label: "field.selfUpdatingApps", card: "card.InstallRouting" },
  { id: "setappBackgroundUpdates", page: "general", label: "field.setappBackgroundUpdates" },
  { id: "brewFallback", page: "general", label: "field.brewFallback" },
  { id: "digestOnlyInstalls", page: "general", label: "field.digestOnlyInstalls" },
  { id: "testFlightDetection", page: "general", label: "field.testFlightDetection" },
  { id: "automaticUpdates", page: "automaticUpdates", label: "field.automaticUpdates", card: "card.AutomaticUpdates" },
  { id: "notifyApps", page: "notifications", label: "field.notifyApps", card: "card.NotifyMeAboutUpdatesTo" },
  { id: "notifyCLITools", page: "notifications", label: "field.notifyCLITools", card: "card.NotifyMeAboutUpdatesTo" },
  { id: "notifyHomebrew", page: "notifications", label: "field.notifyHomebrew", card: "card.NotifyMeAboutUpdatesTo" },
  { id: "keepBackups", page: "backups", label: "field.keepBackups", card: "card.RestorePoints" },
  { id: "pruneOrphanBackups", page: "backups", label: "field.pruneOrphanBackups", card: "card.RestorePoints" },
  { id: "backupLocation", page: "backups", label: "field.backupLocation" },
  { id: "storageCaches", page: "storage", label: "field.storageCaches", card: "card.Caches" },
  { id: "storageAppData", page: "storage", label: "field.storageAppData" },
  { id: "storageSystem", page: "storage", label: "field.storageSystem" },
  { id: "scanFolders", page: "folders", label: "field.scanFolders" },
  { id: "builtInFolders", page: "folders", label: "field.builtInFolders" },
  { id: "selfUpdateCheck", page: "updates", label: "field.selfUpdateCheck" },
  { id: "releaseChannel", page: "updates", label: "field.releaseChannel" },
  { id: "silentSelfUpdate", page: "updates", label: "field.silentSelfUpdate" },
  { id: "reportProblem", page: "updates", label: "field.reportProblem" },
  { id: "githubCLI", page: "github", label: "field.githubCLI", card: "card.GithubCliIntegration" },
  { id: "githubToken", page: "github", label: "field.githubToken" },
  { id: "alcoveLicense", page: "alcove", label: "field.alcoveLicense" },
  { id: "appleDeveloperSignIn", page: "xcode", label: "field.appleDeveloperSignIn" },
  { id: "renewAppleSession", page: "xcode", label: "field.renewAppleSession", card: "card.AppleDeveloperSign-In" },
  { id: "downloadXcode", page: "xcode", label: "field.downloadXcode" },
  { id: "ignoredApps", page: "ignored", label: "field.ignoredApps" },
  { id: "skippedVersions", page: "ignored", label: "field.skippedVersions" },
  { id: "appManagement", page: "diagnostics", label: "field.appManagement", card: "card.Permissions" },
  { id: "fullDiskAccess", page: "diagnostics", label: "field.fullDiskAccess", card: "card.Permissions" },
  { id: "appStoreHelper", page: "diagnostics", label: "field.appStoreHelper", card: "card.Permissions" },
  { id: "lastChecked", page: "diagnostics", label: "field.lastChecked" },
  { id: "recentFailures", page: "diagnostics", label: "field.recentFailures" },
  { id: "recipes", page: "diagnostics", label: "field.recipes" },
];

export function libraryEntries(prefs: import("./preferences").Preferences): Entry[] {
  return [
    ...prefs.ignored.map(app => ({ ...app, id: "ignore-" + app.id, page: "ignored" as const, card: "card.IgnoredApps" })),
    ...prefs.skipped.map(app => ({ ...app, id: "skip-" + app.id, page: "ignored" as const, card: "card.SkippedVersions" })),
    { id: "recipe-orbit", page: "diagnostics", label: "Orbit", card: "card.DetectionRecipes" },
  ];
}
