import type { ApiHealthV1 } from "@sdiqt/protocol";
import type { Tone } from "./format.ts";

const DAY = 86_400_000;

/** Whole days since the newest batch once a full day has passed without one; else undefined. */
export function idleDays(lastBatch: string | null | undefined, now = Date.now()) {
  if (!lastBatch) return undefined;
  const days = Math.floor((now - Date.parse(lastBatch)) / DAY);
  return days >= 1 ? days : undefined;
}

/**
 * The one status line of the landing. A healthy watchtower does not make the
 * rollup live: it says "live" only when sdiqt-1 posted a batch in the last day.
 */
export function networkStatus(
  p: {
    health: Pick<ApiHealthV1, "status"> | undefined;
    failed: boolean;
    /** Undefined while the batch list loads. */
    lastBatch: string | null | undefined;
  },
  now = Date.now(),
): { tone: Tone; label: string } {
  if (!p.health)
    return p.failed
      ? { tone: "bad", label: "Watchtower unreachable" }
      : { tone: "wait", label: "Reading the network" };
  if (p.health.status !== "ok") return { tone: "accent", label: "Watchtower behind" };
  if (p.lastBatch === undefined) return { tone: "wait", label: "Reading the network" };
  const idle = idleDays(p.lastBatch, now);
  if (p.lastBatch === null || idle !== undefined)
    return {
      tone: "accent",
      label: idle ? `Testnet, idle for ${idle} ${idle === 1 ? "day" : "days"}` : "Testnet",
    };
  return { tone: "ok", label: "Testnet live" };
}
