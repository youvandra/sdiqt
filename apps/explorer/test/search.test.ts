import { describe, expect, it } from "vitest";
import { searchHits } from "../src/lib/search.ts";

const ROLLUPS = [
  { rollup_id: "sdiqt-1", batches: "23" },
  { rollup_id: "sealed-scouts-1", batches: "4679" },
  { rollup_id: "wicketgate-pay", batches: "0" },
];

describe("searchHits", () => {
  it("offers pages before anything is typed", () => {
    const hits = searchHits("", ROLLUPS, "sdiqt-1");
    expect(hits.every((h) => h.kind === "Page")).toBe(true);
    expect(hits.length).toBeGreaterThan(3);
  });
  it("finds a rollup by part of its name", () => {
    expect(searchHits("scouts", ROLLUPS, "sdiqt-1")[0]?.to).toBe("/r/sealed-scouts-1");
  });
  it("lists a batch number on the reference first and only where it exists", () => {
    expect(searchHits("#12", ROLLUPS, "sdiqt-1").map((h) => h.to)).toEqual([
      "/r/sdiqt-1?batch=12",
      "/r/sealed-scouts-1?batch=12",
    ]);
    expect(searchHits("500", ROLLUPS, "sdiqt-1")).toHaveLength(1);
  });
});
