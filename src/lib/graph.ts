import "@logseq/libs";

declare const logseq: any;

let cachedIsDb: boolean | null = null;

/**
 * True iff the currently open graph is a Logseq DB graph (not a file graph).
 * Primary path: `logseq.App.checkCurrentIsDbGraph()` (0.3.x).
 * Fallback: `(await logseq.App.getInfo('supportDb')) === true` for older builds.
 * Result is cached; call {@link refreshGraphKind} after `onCurrentGraphChanged`.
 */
export async function isDbGraph(): Promise<boolean> {
  if (cachedIsDb !== null) return cachedIsDb;
  try {
    if (typeof logseq?.App?.checkCurrentIsDbGraph === "function") {
      cachedIsDb = !!(await logseq.App.checkCurrentIsDbGraph());
      return cachedIsDb;
    }
  } catch {
    // fall through
  }
  try {
    const info = await logseq?.App?.getInfo?.("supportDb");
    cachedIsDb = info === true;
    return cachedIsDb;
  } catch {
    cachedIsDb = false;
    return cachedIsDb;
  }
}

export async function refreshGraphKind(): Promise<boolean> {
  cachedIsDb = null;
  return isDbGraph();
}

/** For tests; never call from runtime code. */
export function __resetGraphKindCacheForTests(): void {
  cachedIsDb = null;
}
