// Fresh demo preferences for each visit. These changes never reach the OS.
export const schedule = ["manual", "five", "half", "hourly", "six", "daily"] as const;
export const store = ["full", "incremental"] as const;
export const policy = ["defer", "overwrite"] as const;
export const detection = ["off", "asked", "fresh"] as const;

export const modes = ["Only When Not Running", "Keep Up to Date", "Never"] as const;
export type Mode = typeof modes[number];
export type Backup = { id: string; version: string; mb: number; external: boolean };

export type RemoteHost = {
  id: string;
  connectionID: string;
  name: string;
  host: string;
  user: string;
  port: string;
  identity: string;
  background: boolean;
  cli: "unknown" | "missing" | "ready";
};
export type AppRule = { id: string; label: string; version?: string; installed?: boolean };
export type Download = { version: string; action: "install" | "download" };

const toggles = {
  notifyApps: true,
  notifyCLITools: true,
  notifyHomebrew: true,
  silentSelfUpdate: true,
  githubCLI: true,
  githubToken: false,
  alcoveLicense: false,
  appleDeveloperSignIn: false,
  renewAppleSession: true,
  appManagement: true,
  fullDiskAccess: false,
  appStoreHelper: true,
  offerReports: true,
  cachesCleared: false,
  automaticUpdates: false,
  runningApps: false,
  keepBackups: false,
  pruneOrphanBackups: true,
  launchAtLogin: false,
  animateMenuBarIcon: true,
  hideDockIcon: true,
  appRuntimeTags: true,
  cliRuntimeTags: true,
  autoRelaunch: true,
  setappBackgroundUpdates: true,
  brewFallback: false,
  digestOnlyInstalls: false,
};

export type Toggle = keyof typeof toggles;
export type Preferences = typeof toggles & {
  folders: string[];
  channel: "Stable" | "Beta";
  hosts: RemoteHost[];
  remoteTools: string[];
  ignored: AppRule[];
  skipped: AppRule[];
  downloads: Download[];
  modes: Partial<Record<string, Mode>>;
  starred: string[];
  external: boolean;
  compression: "Faster" | "Smaller";
  backups: Backup[];
  checkFrequency: typeof schedule[number];
  concurrency: number;
  appStoreUpdates: typeof store[number];
  selfUpdatingApps: typeof policy[number];
  testFlightDetection: typeof detection[number];
};

export type PreferenceChange = Partial<Preferences> | ((previous: Preferences) => Partial<Preferences>);

export const defaults: Preferences = {
  ...toggles,
  folders: [],
  channel: "Stable",
  hosts: [],
  remoteTools: [],
  ignored: [{ id: "lumen", label: "Lumen" }],
  skipped: [{ id: "lumen", label: "Lumen", version: "2.0" }],
  downloads: [],
  modes: {},
  starred: [],
  external: false,
  compression: "Faster",
  backups: [
    { id: "example.duo.bruno", version: "4.0.0", mb: 248, external: false },
    { id: "example.duo.maccy", version: "2.3", mb: 22, external: false },
  ],
  checkFrequency: "six",
  concurrency: 12,
  appStoreUpdates: "full",
  selfUpdatingApps: "overwrite",
  testFlightDetection: "off",
};
