import "@logseq/libs";

declare const logseq: any;

export interface PluginSettings {
  pollIntervalMs: number;
  defaultBucketFilter: "all" | "open" | "later" | "now" | "done";
}

const DEFAULTS: PluginSettings = {
  pollIntervalMs: 5000,
  defaultBucketFilter: "open",
};

export function registerSettingsSchema(): void {
  try {
    logseq?.useSettingsSchema?.([
      {
        key: "pollIntervalMs",
        type: "number",
        default: DEFAULTS.pollIntervalMs,
        title: "Progress-bar refresh interval (ms)",
        description:
          "Fallback polling interval when DB.onChanged doesn't fire. Lower = snappier, higher = less work.",
      },
      {
        key: "defaultBucketFilter",
        type: "enum",
        enumChoices: ["all", "open", "later", "now", "done"],
        enumPicker: "select",
        default: DEFAULTS.defaultBucketFilter,
        title: "Todo panel default filter",
        description:
          "Which bucket the side panel shows by default. 'open' = later+now (everything not Done).",
      },
    ]);
  } catch (err) {
    console.warn("[todo-db] failed to register settings schema:", err);
  }
}

function rawSettings(): Partial<PluginSettings> {
  return (logseq?.settings ?? {}) as Partial<PluginSettings>;
}

export function getPollIntervalMs(): number {
  const v = rawSettings().pollIntervalMs;
  if (typeof v === "number" && v >= 500 && v <= 60000) return v;
  return DEFAULTS.pollIntervalMs;
}

export function getDefaultBucketFilter(): PluginSettings["defaultBucketFilter"] {
  const v = rawSettings().defaultBucketFilter;
  if (
    v === "all" ||
    v === "open" ||
    v === "later" ||
    v === "now" ||
    v === "done"
  ) {
    return v;
  }
  return DEFAULTS.defaultBucketFilter;
}

export function onSettingsChanged(
  cb: (next: Partial<PluginSettings>) => void,
): void {
  try {
    logseq?.onSettingsChanged?.(
      (newSettings: Partial<PluginSettings>) => cb(newSettings),
    );
  } catch (err) {
    console.warn("[todo-db] onSettingsChanged subscription failed:", err);
  }
}
