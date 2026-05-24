import "@logseq/libs";

type MaybePromise<T> = T | Promise<T>;

async function detectDbGraph(): Promise<boolean | null> {
  const app = logseq.App as unknown as {
    checkCurrentIsDbGraph?: () => MaybePromise<boolean>;
    getInfo?: (key: string) => MaybePromise<unknown>;
  };

  try {
    if (typeof app.checkCurrentIsDbGraph === "function") {
      const value = await app.checkCurrentIsDbGraph();
      if (typeof value === "boolean") return value;
    }
    if (typeof app.getInfo === "function") {
      const value = await app.getInfo("supportDb");
      if (typeof value === "boolean") return value;
    }
  } catch (err) {
    console.warn("[hello-world] DB graph detection failed:", err);
  }
  return null;
}

async function main(): Promise<void> {
  const isDbGraph = await detectDbGraph();
  console.info("[hello-world] DB graph?", isDbGraph);
  logseq.UI.showMsg("Hello World", "success");
}

logseq.ready(main).catch((err) => {
  console.error("[hello-world] plugin failed to start:", err);
});
