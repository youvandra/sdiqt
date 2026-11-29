import { type RdkClient, RestError } from "@qorechain/rdk";
import { describe, expect, it } from "vitest";
import { ANCHORS_REFUSED_BACKOFF_MS, restChain } from "../src/index.ts";

function clientWith(getAnchors: () => Promise<unknown[]>): {
  client: RdkClient;
  calls: () => number;
} {
  let n = 0;
  const client = {
    rest: {
      getAnchors: async () => {
        n++;
        return getAnchors();
      },
    },
  } as unknown as RdkClient;
  return { client, calls: () => n };
}

describe("restChain anchors", () => {
  it("maps anchors the node returns", async () => {
    const { client } = clientWith(async () => [
      { layerHeight: 3, stateRoot: "0xAB", anchoredAt: 9 },
    ]);
    expect(await restChain(client).anchors("l")).toEqual([
      { layerHeight: 3, stateRoot: "ab", anchoredAt: 9 },
    ]);
  });

  it("reads a layer without anchors while the node refuses its anchor list", async () => {
    let t = 1_000;
    const { client, calls } = clientWith(async () => {
      throw new RestError("REST GET /anchors/l failed: 429 Too Many Requests", 429);
    });
    const chain = restChain(client, () => t);
    expect(await chain.anchors("l")).toEqual([]);
    t += ANCHORS_REFUSED_BACKOFF_MS - 1;
    expect(await chain.anchors("l")).toEqual([]);
    expect(calls()).toBe(1);
    t += 1;
    await chain.anchors("l");
    expect(calls()).toBe(2);
  });

  it("still throws other errors", async () => {
    const { client } = clientWith(async () => {
      throw new RestError("REST GET /anchors/l failed: 500", 500);
    });
    await expect(restChain(client).anchors("l")).rejects.toThrow("500");
  });
});
