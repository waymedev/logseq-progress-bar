import "@logseq/libs";
import type { BlockLike } from "./stats";

declare const logseq: any;

export type Mode = "block" | "page";

export interface ResolvedTarget {
  tree: { children: BlockLike[] };
  mode: Mode;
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
    return { tree: { children: pageTree as BlockLike[] }, mode: "page" };
  }

  return {
    tree: { children: (block.children ?? []) as BlockLike[] },
    mode: "block",
  };
}
