import "@logseq/libs";

declare const logseq: any;

export interface PluginSettings {
  pollIntervalMs: number;
}

const DEFAULTS: PluginSettings = {
  pollIntervalMs: 5000,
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
