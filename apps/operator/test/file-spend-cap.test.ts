import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FileSpendCap } from "../src/index.ts";

describe("FileSpendCap", () => {
  it("resumes the day's spend after a restart", () => {
    const path = join(mkdtempSync(join(tmpdir(), "cap-")), "spend.json");
    const now = () => new Date("2026-11-30T01:00:00Z");
    new FileSpendCap(path, 100n, now).reserve(70n, "first process");
    const restarted = new FileSpendCap(path, 100n, now);
    expect(() => restarted.reserve(40n, "second process")).toThrow(/daily cap/);
    restarted.reserve(30n, "second process");
  });

  it("starts fresh on a new UTC day", () => {
    const path = join(mkdtempSync(join(tmpdir(), "cap-")), "spend.json");
    new FileSpendCap(path, 100n, () => new Date("2026-11-30T23:00:00Z")).reserve(100n, "day one");
    const next = new FileSpendCap(path, 100n, () => new Date("2026-12-01T00:30:00Z"));
    next.reserve(100n, "day two");
  });
});
