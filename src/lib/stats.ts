import { bucketOf, emptyCount, StatusCount } from "./status-map";

export interface BlockLike {
  uuid?: string;
  title?: string;
  content?: string;
  marker?: string;
  properties?: Record<string, unknown>;
  children?: BlockLike[];
  [key: string]: unknown;
}

/**
 * Pull a human-readable status title out of a Logseq block entity, normalising
 * across the three shapes we may see:
 *   - DB graph property entity: `{ uuid, title: 'Doing' }`
 *   - DB graph ident string: `'logseq.property.status/doing'`
 *   - File graph marker (compat fallback): `block.marker === 'DOING'`
 *
 * Returns `undefined` when no status is set.
 */
export function readStatusTitle(b: BlockLike | null | undefined): string | undefined {
  if (!b) return undefined;

  const propRaw =
    (b.properties as Record<string, unknown> | undefined)?.["logseq.property/status"] ??
    (b as Record<string, unknown>)["logseq.property/status"];

  if (propRaw) {
    if (typeof propRaw === "string") {
      const slash = propRaw.lastIndexOf("/");
      const ident = slash >= 0 ? propRaw.slice(slash + 1) : propRaw;
      return ident.charAt(0).toUpperCase() + ident.slice(1);
    }
    if (typeof propRaw === "object") {
      const obj = propRaw as { title?: unknown };
      if (typeof obj.title === "string") return obj.title;
    }
  }

  if (typeof b.marker === "string" && b.marker.length > 0) return b.marker;

  return undefined;
}

/**
 * Walk a tree of blocks and bucket their statuses. Uses `readStatusTitle`
 * + `bucketOf` for each node; recurses into `children`.
 */
export function collectStatus(tree: { children?: BlockLike[] } | null | undefined): StatusCount {
  const acc = emptyCount();
  const walk = (node: BlockLike): void => {
    const title = readStatusTitle(node);
    const bucket = bucketOf(title);
    if (bucket) acc[bucket] += 1;
    for (const c of node.children ?? []) walk(c);
  };
  for (const c of tree?.children ?? []) walk(c);
  return acc;
}
