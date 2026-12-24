import type { ApiRollupListV1 } from "@sdiqt/protocol";

/** Sums over every watched rollup, as `/api/rollups` reports them. */
export interface FleetTotals {
  rollups: number;
  /** Rollups that have posted at least one batch. */
  active: number;
  batches: number;
  final: number;
  match: number;
  wrong: number;
  wrongRejected: number;
  proven: number;
}

export function totalsOf(list: ApiRollupListV1 | undefined): FleetTotals | undefined {
  if (!list) return undefined;
  const sum = (f: (r: ApiRollupListV1["rollups"][number]) => string) =>
    list.rollups.reduce((n, r) => n + Number(f(r)), 0);
  return {
    rollups: list.rollups.length,
    active: list.rollups.filter((r) => Number(r.batches) > 0).length,
    batches: sum((r) => r.batches),
    final: sum((r) => r.final),
    match: sum((r) => r.match),
    wrong: sum((r) => r.mismatches_total),
    wrongRejected: sum((r) => r.mismatches_rejected),
    proven: sum((r) => r.proven),
  };
}

/** The `n` largest rollups by batches, and the batches of all the others together. */
export function largest(list: ApiRollupListV1 | undefined, n: number) {
  const sorted = [...(list?.rollups ?? [])]
    .filter((r) => Number(r.batches) > 0)
    .sort((a, b) => Number(b.batches) - Number(a.batches));
  const rest = sorted.slice(n);
  return {
    top: sorted.slice(0, n),
    restCount: rest.length,
    restBatches: rest.reduce((t, r) => t + Number(r.batches), 0),
  };
}
