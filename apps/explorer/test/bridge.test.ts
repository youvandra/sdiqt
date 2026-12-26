import { describe, expect, it } from "vitest";
import { bridgeSteps, isAddress, toUqor } from "../src/lib/bridge.ts";

const ADDR = "qor1lk7fdflxvyxes9tudqzgkm65uss2pf5ehh6q63";

describe("bridge helpers", () => {
  it("turns QOR into uqor and refuses what the chain cannot hold", () => {
    expect(toUqor("2.5")).toBe("2500000");
    expect(toUqor("0.000001")).toBe("1");
    expect(toUqor("7")).toBe("7000000");
    for (const bad of ["", "0", "0.0000001", "-1", "1e3", "1,5", "."])
      expect(toUqor(bad)).toBeUndefined();
  });

  it("accepts only a qor1 account address", () => {
    expect(isAddress(ADDR)).toBe(true);
    expect(isAddress(`${ADDR}; rm -rf /`)).toBe(false);
    expect(isAddress("0x7a1f")).toBe(false);
  });

  it("writes the amount, recipient and a covering cap into the commands", () => {
    const dep = bridgeSteps("deposit", "2500000", "").at(-1)?.cmd ?? "";
    expect(dep).toContain("--uqor 2500000");
    expect(dep).toContain("--cap-qor 4");
    const wd = bridgeSteps("withdraw", "1000000", ADDR);
    expect(wd[0]?.cmd).toContain(`--recipient ${ADDR}`);
    expect(wd.at(-1)?.cmd).toContain("withdraw-exec");
  });
});
