import "@logseq/libs";
import type { BlockLike } from "./stats";

declare const logseq: any;

export type Mode = "block" | "page";

export interface ResolvedTarget {
  tree: { children: BlockLike[] };
  mode: Mode;
}

const MAX_DEPTH = 32;

function isBlockUuidTuple(c: unknown): c is ["uuid", string] {
  return (
    Array.isArray(c) &&
    c.length >= 2 &&
    c[0] === "uuid" &&
    typeof c[1] === "string"
  );
}

function looksLikeResolvedProps(props: unknown): boolean {
  if (!props || typeof props !== "object") return false;
  const status = (props as Record<string, unknown>)["logseq.property/status"];
  if (status == null) return true; // no status set is a valid resolved state
  if (typeof status === "string") return true;
  if (
    typeof status === "object" &&
    typeof (status as { title?: unknown }).title === "string"
  ) {
    return true;
  }
  return false;
}

/**
 * Walk a raw `block.children` array from the Logseq SDK and produce a clean
 * tree where every node is a full block with resolved properties. Two SDK
 * quirks force the extra work:
 *
 * - In DB graphs `getBlock(uuid, { includeChildren: true })` may return
 *   children as `BlockUUIDTuple` (`['uuid', uuid]`) rather than full entities,
 *   so we re-fetch via `getBlock` to surface them.
 * - `block.properties` on entries returned from `getBlock` is often missing
 *   or holds unresolved entity refs (e.g. `{db/id: N}`); the dedicated
 *   `Editor.getBlockProperties` API returns the normalized `{uuid, title}`
 *   shape the rest of the plugin expects.
 */
async function expandChildren(
  raw: unknown,
  depth = 0,
): Promise<BlockLike[]> {
  if (!Array.isArray(raw) || depth > MAX_DEPTH) return [];

  const out: BlockLike[] = [];
  for (const child of raw) {
    if (!child) continue;

    let entity: Record<string, unknown> | null = null;
    if (isBlockUuidTuple(child)) {
      const fetched = await logseq?.Editor?.getBlock?.(child[1], {
        includeChildren: true,
      });
      if (!fetched) continue;
      entity = fetched as Record<string, unknown>;
    } else if (typeof child === "object") {
      entity = child as Record<string, unknown>;
    } else {
      continue;
    }

    const uuid = entity.uuid;
    let properties = entity.properties as Record<string, unknown> | undefined;
    if (typeof uuid === "string" && !looksLikeResolvedProps(properties)) {
      try {
        const fetchedProps = await logseq?.Editor?.getBlockProperties?.(uuid);
        if (fetchedProps && typeof fetchedProps === "object") {
          properties = fetchedProps as Record<string, unknown>;
        }
      } catch {
        // ignore — leave whatever the entity already had
      }
    }

    const grandchildren = await expandChildren(entity.children, depth + 1);
    out.push({ ...(entity as BlockLike), properties, children: grandchildren });
  }
  return out;
}

/**
 * Resolve a macro target uuid into a tree of blocks plus the rendering mode.
 *
 * Block mode: the host block has children — count statuses among descendants.
 * Page mode:  the host block is a top-of-page block with no children — count
 *             statuses across the entire page.
 *
 * Returns `null` when the target cannot be resolved (deleted, wrong type, etc).
 */
export async function resolveTarget(maybeUUID: string): Promise<ResolvedTarget | null> {
  const block = await logseq?.Editor?.getBlock?.(maybeUUID, { includeChildren: true });
  if (!block) return null;

  const childCount = Array.isArray(block.children) ? block.children.length : 0;
  const pageId = block.page?.id;
  const parentId = block.parent?.id;
  const isPageRootLike = childCount === 0 && pageId && parentId && pageId === parentId;

  if (isPageRootLike) {
    const pageTree = await logseq?.Editor?.getPageBlocksTree?.(pageId);
    if (!Array.isArray(pageTree)) return null;
    const expanded = await expandChildren(pageTree);
    return { tree: { children: expanded }, mode: "page" };
  }

  const expanded = await expandChildren(block.children);
  return { tree: { children: expanded }, mode: "block" };
}
