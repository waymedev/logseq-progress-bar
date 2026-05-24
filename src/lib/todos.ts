import "@logseq/libs";
import { readStatusTitle, BlockLike } from "./stats";
import type { Bucket } from "./status-map";

declare const logseq: any;

/**
 * High-level todo CRUD layer used by the UI (CWM-64). These are thin wrappers
 * around `logseq.Editor` + `logseq.DB.datascriptQuery` against the DB-graph
 * schema. Every function is safe to call before `logseq.ready()`; they just
 * return empty / null when the API surface isn't ready yet.
 */

export type TodoBucket = Bucket;

export interface TodoBlock {
  uuid: string;
  title: string;
  page?: { id: number; name?: string; uuid?: string };
  statusTitle?: string;
  bucket?: TodoBucket;
  deadline?: string;
  scheduled?: string;
  raw: BlockLike;
}

export interface ListTodosOptions {
  /** Filter to one or more buckets (e.g. `["later", "now"]` for "open" todos). */
  buckets?: TodoBucket[];
  /** Restrict to a page name or page UUID. */
  page?: string;
  /** If true, only return blocks on Journal pages. */
  journalOnly?: boolean;
  /** Max rows returned; defaults to 500 to avoid runaway scans. */
  limit?: number;
}

/**
 * List todo blocks across the current DB graph.
 *
 * Uses a datascript query against `:logseq.property/status` and pulls minimal
 * fields. Returns an empty array if the query fails (logged as warn).
 */
export async function listTodos(opts: ListTodosOptions = {}): Promise<TodoBlock[]> {
  const { page, journalOnly, limit = 500 } = opts;

  const clauses: string[] = [
    "[?b :logseq.property/status ?s]",
    "[?s :block/title ?status]",
    "[?b :block/title ?title]",
    "[?b :block/uuid ?uuid]",
    "[?b :block/page ?p]",
  ];

  const inputs: Array<unknown> = [];
  const inParams: string[] = ["$"];

  if (page) {
    clauses.push("[?p :block/name ?page-name]");
    clauses.push("[(= ?page-name ?in-page)]");
    inParams.push("?in-page");
    inputs.push(page.toLowerCase());
  }

  if (journalOnly) {
    clauses.push("[?p :blocks/tags ?tag]");
    clauses.push("[?tag :db/ident :logseq.class/Journal]");
  }

  const query = `[:find ?uuid ?title ?status (pull ?p [:block/name :block/uuid :db/id])
                  :in ${inParams.join(" ")}
                  :where
                  ${clauses.join("\n                  ")}]`;

  let rows: Array<[string, string, string, { "block/name"?: string; "block/uuid"?: string; "db/id"?: number }]> = [];
  try {
    rows = (await logseq?.DB?.datascriptQuery?.(query, ...inputs)) ?? [];
  } catch (err) {
    console.warn("[todo-db] listTodos query failed:", err);
    return [];
  }

  const { bucketOf } = await import("./status-map");
  const wantedBuckets = opts.buckets ? new Set(opts.buckets) : null;

  const out: TodoBlock[] = [];
  for (const [uuid, title, status, pageRef] of rows) {
    const bucket = bucketOf(status) ?? undefined;
    if (wantedBuckets && (!bucket || !wantedBuckets.has(bucket))) continue;
    out.push({
      uuid,
      title,
      page: pageRef
        ? {
            id: pageRef["db/id"] ?? 0,
            name: pageRef["block/name"],
            uuid: pageRef["block/uuid"],
          }
        : undefined,
      statusTitle: status,
      bucket,
      raw: { uuid, title, properties: { "logseq.property/status": { title: status } } },
    });
    if (out.length >= limit) break;
  }
  return out;
}

const TOGGLE_CYCLE: Record<string, string> = {
  Backlog: "Todo",
  Todo: "Doing",
  Doing: "Done",
  "In Review": "Done",
  Done: "Todo",
  Canceled: "Todo",
};

/**
 * Cycle a block's status forward: Backlog → Todo → Doing → Done → Todo (cycle).
 * Uses `logseq.Editor.upsertBlockProperty` to write `:logseq.property/status`.
 * Returns the new status title, or `null` on failure / no block found.
 */
export async function toggleTodoStatus(blockUuid: string): Promise<string | null> {
  const block = await logseq?.Editor?.getBlock?.(blockUuid);
  if (!block) return null;

  const current = readStatusTitle(block as BlockLike) ?? "Todo";
  const next = TOGGLE_CYCLE[current] ?? "Todo";

  try {
    await logseq?.Editor?.upsertBlockProperty?.(
      blockUuid,
      "logseq.property/status",
      next,
    );
    return next;
  } catch (err) {
    console.warn("[todo-db] toggleTodoStatus failed:", err);
    return null;
  }
}

export interface CreateTodoOptions {
  /** Page name or UUID; defaults to today's journal. */
  page?: string;
  /** Status to set; defaults to `"Todo"`. */
  status?: string;
  /** Parent block UUID to nest under. */
  parentUuid?: string;
}

/**
 * Insert a new TODO block. Defaults to appending under today's journal page.
 * Returns the freshly-created block (as returned by `Editor.insertBlock`), or
 * `null` if the insert failed.
 */
export async function createTodo(
  content: string,
  opts: CreateTodoOptions = {},
): Promise<BlockLike | null> {
  const status = opts.status ?? "Todo";
  let target: string | undefined = opts.parentUuid;

  if (!target) {
    const pageName =
      opts.page ?? (await logseq?.Editor?.getCurrentPage?.())?.name ?? todayJournalName();
    target = pageName;
  }

  if (!target) return null;

  try {
    const block = await logseq?.Editor?.insertBlock?.(target, content, {
      sibling: false,
      isPageBlock: !opts.parentUuid,
    });
    if (block?.uuid) {
      await logseq?.Editor?.upsertBlockProperty?.(
        block.uuid,
        "logseq.property/status",
        status,
      );
    }
    return (block ?? null) as BlockLike | null;
  } catch (err) {
    console.warn("[todo-db] createTodo failed:", err);
    return null;
  }
}

export interface TodoMeta {
  uuid?: string;
  statusTitle?: string;
  bucket?: TodoBucket;
  deadline?: string;
  scheduled?: string;
  pageId?: number;
  pageName?: string;
}

/**
 * Extract a flat metadata view from a Logseq block entity. Pure function — no
 * SDK calls — so callers can hand it any BlockLike (e.g. one already fetched
 * in bulk).
 */
export function getTodoMeta(block: BlockLike | null | undefined): TodoMeta {
  if (!block) return {};
  const statusTitle = readStatusTitle(block);
  const props = (block.properties ?? {}) as Record<string, unknown>;
  const deadline = stringOrUndefined(
    props["logseq.property/deadline"] ?? props["deadline"],
  );
  const scheduled = stringOrUndefined(
    props["logseq.property/scheduled"] ?? props["scheduled"],
  );
  const pageRef = (block as Record<string, unknown>)["page"] as
    | { id?: number; name?: string }
    | undefined;
  return {
    uuid: block.uuid,
    statusTitle,
    deadline,
    scheduled,
    pageId: pageRef?.id,
    pageName: pageRef?.name,
  };
}

function stringOrUndefined(v: unknown): string | undefined {
  if (typeof v === "string") return v;
  if (v && typeof v === "object" && "title" in (v as Record<string, unknown>)) {
    const title = (v as { title?: unknown }).title;
    if (typeof title === "string") return title;
  }
  return undefined;
}

function todayJournalName(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}_${m}_${day}`;
}
