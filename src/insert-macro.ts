import "@logseq/libs";

declare const logseq: any;

export const PROGRESS_MACRO = "{{renderer :todomaster}}";

/** Slash command callback: insert the progress-bar macro at the cursor. */
export async function insertProgressMacro(): Promise<void> {
  try {
    await logseq?.Editor?.insertAtEditingCursor?.(PROGRESS_MACRO);
  } catch (err) {
    console.warn("[todo-db] insertProgressMacro failed:", err);
  }
}
