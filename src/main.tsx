import "@logseq/libs";

import { refreshGraphKind, isDbGraph } from "./lib";
import { registerMacroRenderer } from "./macro/macro-renderer";
import { insertProgressMacro } from "./insert-macro";
import { registerSettingsSchema } from "./settings";

import progressBarCss from "./styles/progress-bar.css?raw";

declare const logseq: any;

function injectMacroStyles(): void {
  try {
    logseq?.provideStyle?.(progressBarCss);
  } catch (err) {
    console.warn("[todo-db] provideStyle failed:", err);
  }
}

function registerSlashCommands(): void {
  try {
    logseq?.Editor?.registerSlashCommand?.(
      "[TODO Master] Add Progress Bar",
      async () => {
        await insertProgressMacro();
      },
    );
  } catch (err) {
    console.warn("[todo-db] register slash 'Add Progress Bar' failed:", err);
  }
}

async function bootstrap(): Promise<void> {
  console.info("[todo-db] plugin entry loaded");

  registerSettingsSchema();

  const onDb = await isDbGraph();
  if (!onDb) {
    try {
      await logseq?.UI?.showMsg?.(
        "TODO Master (DB) only works on Logseq DB graphs. The plugin is loaded but the progress bar will show a warning.",
        "warning",
        { timeout: 6000 },
      );
    } catch {
      // ignore
    }
  }

  try {
    logseq?.App?.onCurrentGraphChanged?.(() => {
      void refreshGraphKind();
    });
  } catch {
    // ignore
  }

  injectMacroStyles();
  registerMacroRenderer();
  registerSlashCommands();
}

if (typeof logseq !== "undefined" && typeof logseq?.ready === "function") {
  logseq.ready(bootstrap).catch((err: unknown) => {
    console.error("[todo-db] bootstrap failed:", err);
  });
} else {
  console.warn("[todo-db] logseq global not present; nothing to bootstrap");
}
