import "@logseq/libs";
import { renderToStaticMarkup } from "react-dom/server";
import { Subscription } from "rxjs";

import {
  changeOrTickStream,
  collectStatus,
  isDbGraph,
  resolveTarget,
} from "../lib";
import { NotDbBar, NotFoundBar, ProgressBar } from "../components/ProgressBar";
import { getPollIntervalMs } from "../settings";

declare const logseq: any;

interface SlotState {
  targetUuid: string;
  lastHtml: string;
  sub: Subscription;
}

const slots = new Map<string, SlotState>();

function provide(slot: string, html: string): void {
  const state = slots.get(slot);
  if (state && state.lastHtml === html) return;
  if (state) state.lastHtml = html;
  try {
    logseq?.provideUI?.({
      key: `todomaster-${slot}`,
      slot,
      reset: true,
      template: html,
    });
  } catch (err) {
    console.warn("[todo-db] provideUI failed:", err);
  }
}

async function renderOnce(slot: string, targetUuid: string): Promise<void> {
  const onDb = await isDbGraph();
  if (!onDb) {
    provide(slot, renderToStaticMarkup(<NotDbBar />));
    return;
  }
  const resolved = await resolveTarget(targetUuid);
  if (!resolved) {
    provide(slot, renderToStaticMarkup(<NotFoundBar />));
    return;
  }
  const counts = collectStatus(resolved.tree);
  provide(
    slot,
    renderToStaticMarkup(<ProgressBar status={counts} mode={resolved.mode} />),
  );
}

export function startSlot(slot: string, targetUuid: string): void {
  stopSlot(slot);

  const sub = changeOrTickStream(getPollIntervalMs()).subscribe(() => {
    void renderOnce(slot, targetUuid);
  });

  slots.set(slot, { targetUuid, lastHtml: "", sub });
  void renderOnce(slot, targetUuid);
}

export function stopSlot(slot: string): void {
  const prev = slots.get(slot);
  if (prev) {
    prev.sub.unsubscribe();
    slots.delete(slot);
  }
}

export function activeSlotCount(): number {
  return slots.size;
}
