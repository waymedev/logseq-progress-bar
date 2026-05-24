import "@logseq/libs";
import { startSlot } from "./render-loop";

declare const logseq: any;

const MACRO_PREFIX = ":todomaster";

interface MacroPayload {
  arguments?: string[];
  uuid?: string;
}

interface MacroSlotPayload {
  slot: string;
  payload: MacroPayload;
}

/**
 * Register the {{renderer :todomaster}} macro hook.
 * For every matching slot, start a per-slot render loop.
 */
export function registerMacroRenderer(): void {
  try {
    logseq?.App?.onMacroRendererSlotted?.(
      ({ slot, payload }: MacroSlotPayload) => {
        const first = payload?.arguments?.[0] ?? "";
        if (typeof first !== "string" || !first.startsWith(MACRO_PREFIX)) return;
        const targetUuid = payload?.uuid;
        if (!targetUuid) return;
        startSlot(slot, targetUuid);
      },
    );
  } catch (err) {
    console.warn("[todo-db] failed to register macro renderer:", err);
  }
}
