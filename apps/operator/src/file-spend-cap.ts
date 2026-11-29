/**
 * A SpendCap that keeps the day's spend in a JSON file, so a restarted process
 * (a crash loop under systemd, a reboot) resumes from what was already spent
 * instead of getting a fresh daily allowance.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { SpendCap, type SpendRecord } from "@sdiqt/chain";

export class FileSpendCap extends SpendCap {
  private readonly path: string;

  constructor(path: string, limitUqorPerDay: bigint, now: () => Date = () => new Date()) {
    super(limitUqorPerDay, now, readSpendRecord(path));
    this.path = path;
  }

  override reserve(uqor: bigint, label: string): void {
    super.reserve(uqor, label);
    this.save();
  }

  override release(uqor: bigint): void {
    super.release(uqor);
    this.save();
  }

  private save(): void {
    const { day, spentUqor } = this.snapshot();
    mkdirSync(dirname(this.path), { recursive: true });
    const tmp = `${this.path}.tmp`;
    writeFileSync(tmp, `${JSON.stringify({ day, spentUqor: spentUqor.toString() })}\n`);
    renameSync(tmp, this.path);
  }
}

function readSpendRecord(path: string): SpendRecord | undefined {
  if (!existsSync(path)) return undefined;
  const raw = JSON.parse(readFileSync(path, "utf8")) as { day: string; spentUqor: string };
  return { day: raw.day, spentUqor: BigInt(raw.spentUqor) };
}
