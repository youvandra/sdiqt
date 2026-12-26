import { describe, expect, it } from "vitest";
import { idleDays, networkStatus } from "../src/lib/status.ts";

const NOW = Date.parse("2026-12-24T13:00:00Z");
const ok = { status: "ok" as const };

describe("networkStatus", () => {
  it("says live only with a batch in the last day", () => {
    const fresh = { health: ok, failed: false, lastBatch: "2026-12-24T01:00:00Z" };
    expect(networkStatus(fresh, NOW).label).toBe("Testnet live");
    const old = { health: ok, failed: false, lastBatch: "2026-11-28T02:30:13Z" };
    expect(networkStatus(old, NOW)).toEqual({ tone: "accent", label: "Testnet, idle for 26 days" });
  });
  it("puts a watchtower problem first and never claims live while loading", () => {
    const at = "2026-12-24T01:00:00Z";
    expect(
      networkStatus({ health: { status: "stale" }, failed: false, lastBatch: at }, NOW).label,
    ).toBe("Watchtower behind");
    expect(networkStatus({ health: undefined, failed: true, lastBatch: at }, NOW).tone).toBe("bad");
    expect(networkStatus({ health: ok, failed: false, lastBatch: undefined }, NOW).tone).toBe(
      "wait",
    );
  });
  it("counts whole days", () => {
    expect(idleDays("2026-12-23T12:59:00Z", NOW)).toBe(1);
    expect(idleDays("2026-12-23T13:01:00Z", NOW)).toBeUndefined();
  });
});
