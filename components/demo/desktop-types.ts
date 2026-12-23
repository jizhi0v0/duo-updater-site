export type WindowID = "main" | "settings" | "releases" | "network" | "changes" | "report";
export type UtilityID = Exclude<WindowID, "main" | "settings">;
