import "@logseq/libs";
import { isDbGraph, refreshGraphKind } from "./lib";

declare const logseq: any;

async function bootstrap(): Promise<void> {
  // eslint-disable-next-line no-console
  console.info("[todo-db] plugin entry loaded (CWM-63 scaffold)");

  const onDb = await isDbGraph();
  if (!onDb) {
    try {
      await logseq?.UI?.showMsg?.(
        "TODO Master (DB) only works on Logseq DB graphs. Use the original logseq-plugin-todo-master for file graphs.",
        "warning",
        { timeout: 6000 },
      );
    } catch {
      // showMsg may not exist on very old desktops; safe to ignore
    }
  }

  try {
    logseq?.App?.onCurrentGraphChanged?.(() => {
      void refreshGraphKind();
    });
  } catch {
    // ignore — feature not available, will re-detect on next boot
  }

  // Temporary smoke command — proves the plugin loaded, removed in CWM-64 once
  // the macro renderer + UI ship.
  try {
    logseq?.Editor?.registerSlashCommand?.(
      "[TODO Master DB] Ping",
      async () => {
        await logseq?.UI?.showMsg?.(
          `todo-db plugin loaded. DB graph: ${onDb}`,
          "success",
          { timeout: 4000 },
        );
      },
    );
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[todo-db] failed to register smoke slash command:", err);
  }
}

if (typeof logseq !== "undefined" && typeof logseq?.ready === "function") {
  logseq.ready(bootstrap).catch((err: unknown) => {
    // eslint-disable-next-line no-console
    console.error("[todo-db] bootstrap failed:", err);
  });
} else {
  // eslint-disable-next-line no-console
  console.warn("[todo-db] logseq global not present; nothing to bootstrap");
}
