import type { ApiRollupSummaryV1 } from "@sdiqt/protocol";
import { num } from "./format.ts";
import { rollupPath } from "./rollup.ts";

export interface Hit {
  label: string;
  kind: "Page" | "Rollup" | "Batch" | "Transaction";
  to: string;
}

const PAGES: Hit[] = [
  { label: "Bridge", kind: "Page", to: "/bridge" },
  { label: "Explorer", kind: "Page", to: "/rollups" },
  { label: "Ecosystem", kind: "Page", to: "/ecosystem" },
  { label: "Stats", kind: "Page", to: "/stats" },
  { label: "Verify a proof", kind: "Page", to: "/#verify" },
  { label: "Known limits", kind: "Page", to: "/#security" },
];

/** Pages, rollups and batch numbers that match; largest rollups first. */
export function searchHits(
  query: string,
  rollups: Pick<ApiRollupSummaryV1, "rollup_id" | "batches">[],
  reference: string,
): Hit[] {
  const q = query.trim().toLowerCase();
  const byBatches = [...rollups].sort((a, b) => Number(b.batches) - Number(a.batches));
  const hits = PAGES.filter((p) => p.label.toLowerCase().includes(q));
  for (const r of byBatches)
    if (q !== "" && r.rollup_id.toLowerCase().includes(q))
      hits.push({ label: r.rollup_id, kind: "Rollup", to: rollupPath(r.rollup_id) });
  const n = /^#?([0-9]{1,12})$/.exec(q)?.[1];
  if (n !== undefined) {
    const first = byBatches.filter((r) => r.rollup_id === reference);
    const others = byBatches.filter((r) => r.rollup_id !== reference);
    for (const r of [...first, ...others])
      if (Number(n) < Number(r.batches))
        hits.push({
          label: `${r.rollup_id} batch ${num(n)}`,
          kind: "Batch",
          to: rollupPath(r.rollup_id, String(Number(n))),
        });
  }
  return hits;
}
