import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resolveTarget } from "../src/lib/target-resolver";
import { collectStatus } from "../src/lib/stats";

type LooseBlock = Record<string, unknown>;

interface FakeStore {
  byUuid: Record<string, LooseBlock>;
  props: Record<string, Record<string, unknown>>;
  pageTrees?: Record<string, LooseBlock[]>;
}

function installLogseq(store: FakeStore) {
  const getBlock = vi.fn(async (id: string) => store.byUuid[id] ?? null);
  const getBlockProperties = vi.fn(async (id: string) => store.props[id] ?? null);
  const getPageBlocksTree = vi.fn(
    async (id: number | string) => store.pageTrees?.[String(id)] ?? null,
  );

  (globalThis as Record<string, unknown>).logseq = {
    Editor: { getBlock, getBlockProperties, getPageBlocksTree },
  };
  return { getBlock, getBlockProperties, getPageBlocksTree };
}

describe("resolveTarget", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    delete (globalThis as Record<string, unknown>).logseq;
    vi.restoreAllMocks();
  });

  it("expands BlockUUIDTuple children and fetches their properties (DB graph)", async () => {
    const store: FakeStore = {
      byUuid: {
        root: {
          uuid: "root",
          id: 725,
          page: { id: 701 },
          parent: { id: 700 },
          // SDK returns child as a BlockUUIDTuple, not a full BlockEntity.
          children: [["uuid", "child-1"]],
        },
        "child-1": {
          uuid: "child-1",
          id: 726,
          title: "test it",
          // unresolved entity ref — what file-graph code paths would silently drop
          "logseq.property/status": { id: 73 },
          children: [],
        },
      },
      props: {
        "child-1": {
          // getBlockProperties resolves the entity ref to {uuid, title}
          "logseq.property/status": { uuid: "status-uuid", title: "Backlog" },
        },
      },
    };
    const spies = installLogseq(store);

    const resolved = await resolveTarget("root");
    expect(resolved).not.toBeNull();
    expect(resolved!.mode).toBe("block");
    expect(resolved!.tree.children).toHaveLength(1);
    expect(resolved!.tree.children[0]!.uuid).toBe("child-1");

    // collectStatus should see the Backlog → later bucket once properties are populated
    expect(collectStatus(resolved!.tree)).toEqual({ done: 0, now: 0, later: 1 });

    expect(spies.getBlock).toHaveBeenCalledWith("root", { includeChildren: true });
    expect(spies.getBlock).toHaveBeenCalledWith("child-1", { includeChildren: true });
    expect(spies.getBlockProperties).toHaveBeenCalledWith("child-1");
  });

  it("does not re-fetch properties when the entity already has a resolved status", async () => {
    const store: FakeStore = {
      byUuid: {
        root: {
          uuid: "root",
          id: 100,
          page: { id: 200 },
          parent: { id: 199 },
          children: [
            {
              uuid: "child-a",
              id: 101,
              properties: {
                "logseq.property/status": { uuid: "s1", title: "Doing" },
              },
              children: [],
            },
          ],
        },
      },
      props: {},
    };
    const spies = installLogseq(store);

    const resolved = await resolveTarget("root");
    expect(resolved!.mode).toBe("block");
    expect(collectStatus(resolved!.tree)).toEqual({ done: 0, now: 1, later: 0 });
    expect(spies.getBlockProperties).not.toHaveBeenCalled();
  });

  it("recursively expands grandchildren that arrive as tuples", async () => {
    const store: FakeStore = {
      byUuid: {
        root: {
          uuid: "root",
          id: 1,
          page: { id: 9 },
          parent: { id: 8 },
          children: [
            {
              uuid: "mid",
              id: 2,
              properties: {
                "logseq.property/status": { title: "Doing" },
              },
              children: [["uuid", "leaf"]],
            },
          ],
        },
        leaf: {
          uuid: "leaf",
          id: 3,
          children: [],
        },
      },
      props: {
        leaf: {
          "logseq.property/status": { title: "Done" },
        },
      },
    };
    installLogseq(store);

    const resolved = await resolveTarget("root");
    expect(collectStatus(resolved!.tree)).toEqual({ done: 1, now: 1, later: 0 });
  });

  it("switches to page mode when the host block is top-of-page with no children", async () => {
    const store: FakeStore = {
      byUuid: {
        host: {
          uuid: "host",
          id: 500,
          page: { id: 500 },
          parent: { id: 500 },
          children: [],
        },
        pa: {
          uuid: "pa",
          id: 501,
          properties: { "logseq.property/status": { title: "Done" } },
          children: [],
        },
      },
      props: {},
      pageTrees: {
        "500": [
          {
            uuid: "pa",
            id: 501,
            properties: { "logseq.property/status": { title: "Done" } },
            children: [],
          },
        ],
      },
    };
    installLogseq(store);

    const resolved = await resolveTarget("host");
    expect(resolved!.mode).toBe("page");
    expect(collectStatus(resolved!.tree)).toEqual({ done: 1, now: 0, later: 0 });
  });

  it("returns null when the host block cannot be resolved", async () => {
    installLogseq({ byUuid: {}, props: {} });
    expect(await resolveTarget("missing")).toBeNull();
  });
});
