/** What the tower reads from QoreChain, behind an interface so tests need no node. */
import { isRestNotFound, type RdkClient, RestError } from "@qorechain/rdk";
import type { ChainRecord } from "./settle.ts";

export interface AnchorFact {
  layerHeight: number;
  stateRoot: string;
  anchoredAt: number;
}

export interface TowerChain {
  batch(rollupId: string, index: string): Promise<ChainRecord>;
  /** The layer's anchors, or null while the node refuses to list them. */
  anchors(layerId: string): Promise<AnchorFact[] | null>;
  tip(): Promise<bigint>;
  retentionBlocks(): Promise<bigint>;
  challengeWindowSec(rollupId: string): Promise<number>;
}

const norm = (h: string) => h.replace(/^0x/, "").toLowerCase();

/** How long a layer whose anchor list the node refuses is read without anchors. */
export const ANCHORS_REFUSED_BACKOFF_MS = 30 * 60_000;

/**
 * The node answers the anchor-list query with 429 (gRPC RESOURCE_EXHAUSTED)
 * once a layer's anchors exceed the 10 MB gRPC message cap, and the query has
 * no pagination. The tower then reads that layer without anchors (null): the
 * chain record or a stored settlement stands in for the anchor, and the list is
 * asked for again later.
 */
export function restChain(client: RdkClient, now: () => number = Date.now): TowerChain {
  const refusedUntil = new Map<string, number>();
  return {
    async batch(rollupId, index) {
      try {
        const b = await client.rest.getBatch(rollupId, BigInt(index));
        return {
          kind: "found",
          status: b.status,
          stateRoot: norm(b.stateRoot),
          withdrawalsRoot: norm(b.withdrawalsRoot),
          dataHash: norm(b.dataHash),
          submittedHeight: b.submittedAt,
          submittedTime: b.submittedTime,
        };
      } catch (err) {
        if (isRestNotFound(err)) return { kind: "missing" };
        throw err;
      }
    },
    async anchors(layerId) {
      if ((refusedUntil.get(layerId) ?? 0) > now()) return null;
      try {
        return (await client.rest.getAnchors(layerId)).map((a) => ({
          layerHeight: a.layerHeight,
          stateRoot: norm(a.stateRoot),
          anchoredAt: a.anchoredAt,
        }));
      } catch (err) {
        if (isRestNotFound(err)) return [];
        if (err instanceof RestError && err.status === 429) {
          refusedUntil.set(layerId, now() + ANCHORS_REFUSED_BACKOFF_MS);
          return null;
        }
        throw err;
      }
    },
    tip: async () => BigInt(await client.rest.getLatestHeight()),
    retentionBlocks: async () =>
      BigInt((await client.rest.getParams()).finalizedBatchRetentionBlocks ?? 432_000),
    challengeWindowSec: async (rollupId) =>
      Number((await client.rest.getRollup(rollupId)).challengeWindowSec ?? 3600),
  };
}
