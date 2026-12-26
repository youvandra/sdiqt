import { type FileHandle, mkdir, open, rename } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { bytesToHex, EMPTY_INBOX_ACC, inboxAccumulate, type RdkClient } from "@qorechain/rdk";
import {
  ArchiveError,
  ArchiveLagError,
  BATCH_EVENT,
  type BatchRecord,
  batchRecords,
  DEPOSIT_EVENT,
  depositRecords,
  type InboxRecord,
  inboxGaps,
  mergeBatches,
  mergeInbox,
  POST_EVENT,
  postRecords,
  type TxResponse,
} from "./records.ts";

export const INBOX_FILE = "inbox.jsonl";
export const BATCHES_FILE = "batches.jsonl";

export interface ArchiveRun {
  rollupId: string;
  /** Lowest height queried (inclusive); 0 on a first run. */
  fromHeight: string;
  entries: number;
  batches: number;
  newEntries: number;
  newBatches: number;
  /** Inbox head on the chain and whether the replayed accumulator matches it. */
  headSequence: string;
  headAccMatches: boolean;
}

/** The accumulator after replaying `entries` (which must start at sequence 1) from empty. */
export function replayAccumulator(
  chainId: string,
  rollupId: string,
  entries: InboxRecord[],
): string {
  let acc: Uint8Array = EMPTY_INBOX_ACC;
  entries.forEach((e, i) => {
    if (e.sequence !== String(i + 1)) throw new ArchiveError(`inbox entry ${i + 1} is missing`);
    acc = inboxAccumulate({
      chainId,
      rollupId,
      prevAcc: acc,
      sequence: BigInt(e.sequence),
      height: BigInt(e.height),
      poster: e.poster,
      dataHash: e.data_hash,
    });
  });
  return bytesToHex(acc);
}

/**
 * Read a JSONL file one line at a time. The largest inbox runs to tens of MB:
 * holding the whole text and its split lines next to the parsed records at once
 * roughly tripled the peak.
 */
async function readRecords<T>(path: string): Promise<T[]> {
  let file: FileHandle;
  try {
    file = await open(path, "r");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const out: T[] = [];
  const lines = createInterface({
    input: file.createReadStream({ encoding: "utf8" }),
    crlfDelay: Infinity,
  });
  try {
    for await (const line of lines) {
      if (line.trim() !== "") out.push(JSON.parse(line) as T);
    }
  } finally {
    lines.close();
    await file.close().catch(() => {});
  }
  return out;
}

/** Write `records` as JSONL to a temp file in chunks, then rename it into place. */
async function writeAtomic(path: string, records: readonly object[]): Promise<void> {
  const tmp = `${path}.tmp`;
  const file = await open(tmp, "w");
  try {
    let chunk = "";
    for (const r of records) {
      chunk += `${JSON.stringify(r)}\n`;
      if (chunk.length >= 1 << 20) {
        await file.write(chunk);
        chunk = "";
      }
    }
    if (chunk) await file.write(chunk);
  } finally {
    await file.close();
  }
  await rename(tmp, path);
}

export async function readArchive(
  dir: string,
): Promise<{ entries: InboxRecord[]; batches: BatchRecord[] }> {
  const [entries, batches] = await Promise.all([
    readRecords<InboxRecord>(join(dir, INBOX_FILE)),
    readRecords<BatchRecord>(join(dir, BATCHES_FILE)),
  ]);
  return { entries, batches };
}

function maxHeight(records: Array<{ height: string }>): bigint {
  return records.reduce((m, r) => (BigInt(r.height) > m ? BigInt(r.height) : m), 0n);
}

/**
 * Catch the archive of `rollupId` in `dir` up with the chain. It re-reads from
 * the highest archived height (inclusive) so a half-written block is never
 * skipped, merges, checks the replayed accumulator against the chain head and
 * writes both files atomically. Running it twice on the same history gives
 * identical files.
 */
export async function catchUp(input: {
  client: RdkClient;
  chainId: string;
  rollupId: string;
  dir: string;
  fromHeight?: bigint;
}): Promise<ArchiveRun> {
  const { client, chainId, rollupId, dir } = input;
  await mkdir(dir, { recursive: true });
  const old = await readArchive(dir);
  const from = input.fromHeight ?? maxHeight([...old.entries, ...old.batches]);

  // Read the head before searching: the index then holds at least as much as
  // the head unless it lags, and entries past the head are simply not checked yet.
  const inbox = await client.rest.getInbox(rollupId);
  const search = (event: string) => {
    const q = `${event}.rollup_id='${rollupId}'${from > 0n ? ` AND tx.height>=${from}` : ""}`;
    return client.rest.searchTxs(q, { maxPages: 1000 }) as Promise<TxResponse[]>;
  };
  const [posts, deposits, batches] = await Promise.all([
    search(POST_EVENT),
    search(DEPOSIT_EVENT),
    search(BATCH_EVENT),
  ]);

  const entries = mergeInbox(
    old.entries,
    postRecords(rollupId, posts),
    depositRecords(rollupId, deposits),
  );
  const allBatches = mergeBatches(old.batches, batchRecords(rollupId, batches));

  const gaps = inboxGaps(entries);
  if (gaps.length > 0) {
    throw new ArchiveError(
      `inbox of ${rollupId} has gaps at ${gaps.slice(0, 5).join(", ")}; re-run with --from-height 0`,
    );
  }

  const head = String(inbox.headSequence);
  const upToHead = entries.filter((e) => BigInt(e.sequence) <= BigInt(head));
  if (upToHead.length < Number(head)) {
    throw new ArchiveLagError(rollupId, String(upToHead.length), head);
  }
  const headAccMatches =
    replayAccumulator(chainId, rollupId, upToHead) ===
    inbox.headAcc.replace(/^0x/, "").toLowerCase();
  if (!headAccMatches) {
    throw new ArchiveError(
      `replayed inbox accumulator of ${rollupId} does not match the chain head ${head}`,
    );
  }

  await writeAtomic(join(dir, INBOX_FILE), entries);
  await writeAtomic(join(dir, BATCHES_FILE), allBatches);

  return {
    rollupId,
    fromHeight: from.toString(),
    entries: entries.length,
    batches: allBatches.length,
    newEntries: entries.length - old.entries.length,
    newBatches: allBatches.length - old.batches.length,
    headSequence: head,
    headAccMatches,
  };
}
