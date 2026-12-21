// Fresh demo preferences for each visit. These changes never reach the OS.
export const schedule = ["manual", "five", "half", "hourly", "six", "daily"] as const;
export const store = ["full", "incremental"] as const;
export const policy = ["defer", "overwrite"] as const;
export const detection = ["off", "asked", "fresh"] as const;

const toggles = {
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
  checkFrequency: typeof schedule[number];
  concurrency: number;
  appStoreUpdates: typeof store[number];
  selfUpdatingApps: typeof policy[number];
  testFlightDetection: typeof detection[number];
};

export const defaults: Preferences = {
  ...toggles,
  checkFrequency: "six",
  concurrency: 12,
  appStoreUpdates: "full",
  selfUpdatingApps: "overwrite",
  testFlightDetection: "off",
};
