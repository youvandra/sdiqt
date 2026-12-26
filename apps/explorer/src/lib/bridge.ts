/** Pure helpers of the bridge page: amounts, addresses and the CLI commands it writes. */

export type Direction = "deposit" | "withdraw";

/** "2.5" to "2500000" uqor; undefined unless it is a positive amount with at most 6 decimals. */
export function toUqor(amount: string): string | undefined {
  const m = /^([0-9]{1,9})(?:\.([0-9]{1,6}))?$/.exec(amount.trim());
  if (!m) return undefined;
  const uqor = BigInt(m[1] ?? "0") * 1_000_000n + BigInt((m[2] ?? "").padEnd(6, "0"));
  return uqor > 0n ? uqor.toString() : undefined;
}

/** Shape check only; the chain has the last word on the address. */
export const isAddress = (a: string) => /^qor1[02-9ac-hj-np-z]{38}$/.test(a.trim());

/** Whole-QOR spend cap that covers the amount and leaves at least 1 QOR for fees. */
const capQor = (uqor: string) => (BigInt(uqor) / 1_000_000n + 2n).toString();

const CLI = "node apps/operator/src/accounts-cli.ts";

export interface BridgeStep {
  title: string;
  body: string;
  cmd: string;
}

export const SETUP: BridgeStep = {
  title: "Set up two keys",
  body: "One QoreChain wallet and one rollup key, written to files that git ignores. Fund the printed address with diana testnet QOR, then register its post-quantum key.",
  cmd: `mkdir -p secrets
${CLI} new --out secrets/wallet.txt
${CLI} l2-new --out secrets/rollup-key.txt
SDIQT_LIVE=yes ${CLI} register --mnemonic-file secrets/wallet.txt --cap-qor 1 --send`,
};

export function bridgeSteps(dir: Direction, uqor: string, recipient: string): BridgeStep[] {
  if (dir === "deposit")
    return [
      SETUP,
      {
        title: "Deposit",
        body: "Moves the amount from your wallet into the rollup's deposit pool. The next batch credits your rollup key.",
        cmd: `SDIQT_LIVE=yes ${CLI} deposit --uqor ${uqor} \\
  --mnemonic-file secrets/wallet.txt --l2-key secrets/rollup-key.txt \\
  --cap-qor ${capQor(uqor)} --send`,
      },
    ];
  return [
    {
      title: "Post the withdrawal",
      body: "Signs the withdrawal with your ML-DSA-44 rollup key and posts it to the inbox. Use your account's next nonce; the first is 0.",
      cmd: `SDIQT_LIVE=yes ${CLI} l2-send --uqor ${uqor} --nonce 0 \\
  --recipient ${recipient} \\
  --l2-key secrets/rollup-key.txt --mnemonic-file secrets/wallet.txt \\
  --cap-qor 1 --send`,
    },
    {
      title: "Wait for the batch to settle",
      body: "Find the batch that carries your entry in the explorer. It turns final when its one-hour challenge window closes.",
      cmd: "node apps/archiver/src/cli.ts --rollup sdiqt-1 --out data/archive",
    },
    {
      title: "Get paid",
      body: "Rebuilds the Merkle path from the archive and has QoreChain pay the recipient. Replace BATCH with the batch number.",
      cmd: `SDIQT_LIVE=yes ${CLI} withdraw-exec --batch BATCH \\
  --recipient ${recipient} \\
  --mnemonic-file secrets/wallet.txt --cap-qor 1 --send`,
    },
  ];
}
