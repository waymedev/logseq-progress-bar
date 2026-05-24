/**
 * Bucket mapping from DB-graph `:logseq.property/status` titles to the three
 * progress-bar buckets used by the original plugin.
 *
 * `Canceled` deliberately returns `null` so callers can skip it from totals
 * (mirrors "Cancel != Done" semantics).
 */
export type Bucket = "done" | "now" | "later";
export type StatusCount = Record<Bucket, number>;

const TITLE_TO_BUCKET: Record<string, Bucket | "skip"> = {
  Backlog: "later",
  Todo: "later",
  Doing: "now",
  "In Review": "now",
  Done: "done",
  Canceled: "skip",
};

const FILE_MARKER_TO_BUCKET: Record<string, Bucket> = {
  TODO: "later",
  LATER: "later",
  DOING: "now",
  NOW: "now",
  DONE: "done",
};

/**
 * Map a status title (DB graph) or marker string (file graph fallback) to a
 * bucket. Returns `null` for `Canceled` or empty input. Unknown values fall
 * back to `"later"` and emit one `console.warn`.
 */
export function bucketOf(statusTitle: string | undefined | null): Bucket | null {
  if (!statusTitle) return null;
  const upper = statusTitle.toUpperCase();
  if (upper in FILE_MARKER_TO_BUCKET) return FILE_MARKER_TO_BUCKET[upper]!;
  const dbHit = TITLE_TO_BUCKET[statusTitle];
  if (dbHit === "skip") return null;
  if (dbHit) return dbHit;
  console.warn(`[todo-db] unknown status "${statusTitle}", treating as 'later'`);
  return "later";
}

export const emptyCount = (): StatusCount => ({ done: 0, now: 0, later: 0 });

export function totalOf(count: StatusCount): number {
  return count.done + count.now + count.later;
}
