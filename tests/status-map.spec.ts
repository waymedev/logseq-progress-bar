import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  bucketOf,
  emptyCount,
  totalOf,
} from "../src/lib/status-map";
import { readStatusTitle, collectStatus } from "../src/lib/stats";

describe("bucketOf", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("maps DB titles to buckets", () => {
    expect(bucketOf("Backlog")).toBe("later");
    expect(bucketOf("Todo")).toBe("later");
    expect(bucketOf("Doing")).toBe("now");
    expect(bucketOf("In Review")).toBe("now");
    expect(bucketOf("Done")).toBe("done");
  });

  it("skips Canceled (returns null so totals don't grow)", () => {
    expect(bucketOf("Canceled")).toBeNull();
  });

  it("maps legacy file-graph markers to the same buckets", () => {
    expect(bucketOf("TODO")).toBe("later");
    expect(bucketOf("LATER")).toBe("later");
    expect(bucketOf("DOING")).toBe("now");
    expect(bucketOf("NOW")).toBe("now");
    expect(bucketOf("DONE")).toBe("done");
  });

  it("returns null for empty input", () => {
    expect(bucketOf(undefined)).toBeNull();
    expect(bucketOf(null)).toBeNull();
    expect(bucketOf("")).toBeNull();
  });

  it("falls back to 'later' for unknown titles and warns once", () => {
    const warn = vi.spyOn(console, "warn");
    expect(bucketOf("WaitingOnVendor")).toBe("later");
    expect(warn).toHaveBeenCalled();
  });
});

describe("totalOf", () => {
  it("sums buckets", () => {
    expect(totalOf(emptyCount())).toBe(0);
    expect(totalOf({ done: 2, now: 1, later: 3 })).toBe(6);
  });
});

describe("readStatusTitle", () => {
  it("reads property-entity shape", () => {
    expect(
      readStatusTitle({
        uuid: "x",
        properties: { "logseq.property/status": { title: "Doing" } },
      }),
    ).toBe("Doing");
  });

  it("reads ident-string shape and Title-cases it", () => {
    expect(
      readStatusTitle({
        uuid: "x",
        properties: { "logseq.property/status": "logseq.property.status/doing" },
      }),
    ).toBe("Doing");
  });

  it("falls back to legacy marker", () => {
    expect(readStatusTitle({ uuid: "x", marker: "TODO" })).toBe("TODO");
  });

  it("returns undefined when no status present", () => {
    expect(readStatusTitle({ uuid: "x" })).toBeUndefined();
    expect(readStatusTitle(null)).toBeUndefined();
  });
});

describe("collectStatus", () => {
  it("walks nested trees and buckets every node", () => {
    const tree = {
      children: [
        {
          uuid: "a",
          properties: { "logseq.property/status": { title: "Doing" } },
          children: [
            {
              uuid: "a1",
              properties: { "logseq.property/status": { title: "Done" } },
            },
            {
              uuid: "a2",
              properties: { "logseq.property/status": { title: "Todo" } },
              children: [
                {
                  uuid: "a2a",
                  properties: { "logseq.property/status": { title: "Canceled" } },
                },
              ],
            },
          ],
        },
        {
          uuid: "b",
          properties: { "logseq.property/status": { title: "Done" } },
        },
      ],
    };
    // 2 Done, 1 Doing, 1 Todo, 1 Canceled (skipped)
    expect(collectStatus(tree)).toEqual({ done: 2, now: 1, later: 1 });
  });

  it("returns empty count for nullish input", () => {
    expect(collectStatus(null)).toEqual({ done: 0, now: 0, later: 0 });
    expect(collectStatus({ children: [] })).toEqual({ done: 0, now: 0, later: 0 });
  });
});
