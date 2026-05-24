import "@logseq/libs";
import { createRoot, type Root } from "react-dom/client";
import { StrictMode, useState } from "react";

import { isDbGraph, refreshGraphKind } from "./lib";
import { registerMacroRenderer } from "./macro/macro-renderer";
import { insertProgressMacro } from "./insert-macro";
import { registerSettingsSchema } from "./settings";
import { TodoPanel } from "./components/TodoPanel";

import progressBarCss from "./styles/progress-bar.css?raw";
import "./styles/panel.css";

declare const logseq: any;

const TOOLBAR_KEY = "todo-db-toolbar";

function openPanel(): void {
  try {
    logseq?.showMainUI?.();
  } catch (err) {
    console.warn("[todo-db] showMainUI failed:", err);
  }
}

function closePanel(): void {
  try {
    logseq?.hideMainUI?.();
  } catch (err) {
    console.warn("[todo-db] hideMainUI failed:", err);
  }
}

function PanelRoot() {
  const [, setNonce] = useState(0);
  return <TodoPanel onClose={() => { closePanel(); setNonce((n) => n + 1); }} />;
}

function mountPanel(): Root | null {
  const root = document.getElementById("app");
  if (!root) {
    console.warn("[todo-db] #app missing; panel not mounted");
    return null;
  }
  const r = createRoot(root);
  r.render(
    <StrictMode>
      <PanelRoot />
    </StrictMode>,
  );
  return r;
}

function injectMacroStyles(): void {
  try {
    logseq?.provideStyle?.(progressBarCss);
  } catch (err) {
    console.warn("[todo-db] provideStyle failed:", err);
  }
}

function registerToolbar(): void {
  try {
    logseq?.App?.registerUIItem?.("toolbar", {
      key: TOOLBAR_KEY,
      template:
        '<a data-on-click="openTodoPanel" title="TODO Master (DB)" class="button">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="3" y="4" width="18" height="16" rx="2"/>' +
        '<path d="M8 10l3 3 5-5"/></svg></a>',
    });
  } catch (err) {
    console.warn("[todo-db] registerUIItem(toolbar) failed:", err);
  }

  try {
    logseq?.provideModel?.({
      openTodoPanel: () => openPanel(),
    });
  } catch (err) {
    console.warn("[todo-db] provideModel failed:", err);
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

  try {
    logseq?.Editor?.registerSlashCommand?.(
      "[TODO Master] Open Panel",
      async () => {
        openPanel();
      },
    );
  } catch (err) {
    console.warn("[todo-db] register slash 'Open Panel' failed:", err);
  }
}

async function bootstrap(): Promise<void> {
  console.info("[todo-db] plugin entry loaded");

  registerSettingsSchema();

  const onDb = await isDbGraph();
  if (!onDb) {
    try {
      await logseq?.UI?.showMsg?.(
        "TODO Master (DB) only works on Logseq DB graphs. The plugin is loaded but UI will show a warning.",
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
  registerToolbar();
  mountPanel();

  // Keep iframe hidden until the user opens it.
  try {
    logseq?.setMainUIInlineStyle?.({
      zIndex: 11,
      position: "fixed",
      right: "1rem",
      top: "3.5rem",
      width: "min(92vw, 28rem)",
      maxHeight: "80vh",
      overflow: "auto",
      borderRadius: "0.75rem",
      boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
    });
  } catch {
    // ignore
  }
}

if (typeof logseq !== "undefined" && typeof logseq?.ready === "function") {
  logseq.ready(bootstrap).catch((err: unknown) => {
    console.error("[todo-db] bootstrap failed:", err);
  });
} else {
  console.warn("[todo-db] logseq global not present; nothing to bootstrap");
}
