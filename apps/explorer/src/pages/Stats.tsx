import type { ApiRollupSummaryV1 } from "@sdiqt/protocol";
import { Link } from "react-router";
import { api, usePolled } from "../lib/api.ts";
import { SITE, useDocumentTitle } from "../lib/dom.ts";
import { useFleet } from "../lib/fleet.ts";
import { duration, num } from "../lib/format.ts";
import { rollupPath } from "../lib/rollup.ts";
import { totalsOf } from "../lib/totals.ts";
import { FleetActivity } from "../sections/Rollups.tsx";

const TABS = [
  { id: "activity", label: "Activity" },
  { id: "rollups", label: "Rollups" },
  { id: "wrong-roots", label: "Wrong roots" },
  { id: "proofs", label: "Proofs" },
];

/** Totals and charts over every watched rollup. */
export function Stats() {
  useDocumentTitle(`Stats · ${SITE}`);
  const rollups = usePolled(api.rollups, "rollups", 30_000);
  const counts = usePolled(api.counts, "counts", 60_000);
  const fleet = useFleet(rollups.data);
  const t = totalsOf(rollups.data);
  const rows = rollups.data?.rollups ?? [];
  const latency = counts.data?.proof_latency_s;
  const v = (n: number | undefined) =>
    n !== undefined ? num(n) : rollups.error ? "Unavailable" : "Reading";

  return (
    <section className="page-band" aria-labelledby="stats-title">
      <h1 className="page-title" id="stats-title">
        Network statistics
      </h1>
      <nav className="tabs" aria-label="Statistics">
        {TABS.map((x) => (
          <Link key={x.id} to={`/stats#${x.id}`}>
            {x.label}
          </Link>
        ))}
      </nav>
      <dl className="kpis">
        {[
          ["Batches", v(t?.batches)],
          ["Rollups", v(t?.rollups)],
          ["Final", v(t?.final)],
          ["Roots match", v(t?.match)],
          ["Wrong roots rejected", t ? `${num(t.wrongRejected)}/${num(t.wrong)}` : v(undefined)],
          ["Proven by a STARK", v(t?.proven)],
        ].map(([k, val]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{val}</dd>
          </div>
        ))}
      </dl>

      <div className="stats-block" id="activity">
        <h2>Activity</h2>
        <FleetActivity list={rollups.data} fleet={fleet} />
      </div>

      <div className="stats-pair">
        <div className="stats-block" id="rollups">
          <h2>Batches by rollup</h2>
          <Bars
            rows={rows}
            value={(r) => Number(r.batches)}
            reference={rollups.data?.reference}
            empty="No batches yet."
          />
        </div>
        <div className="stats-block" id="wrong-roots">
          <h2>Wrong roots found by rollup</h2>
          <Bars
            rows={rows}
            value={(r) => Number(r.mismatches_total)}
            reference={rollups.data?.reference}
            empty="No wrong root found."
          />
        </div>
      </div>

      <div className="stats-block" id="proofs">
        <h2>Proofs on sdiqt-1</h2>
        <dl className="kpis kpis-left">
          <div>
            <dt>Median time to proof</dt>
            <dd>{latency?.median != null ? duration(latency.median) : "Reading"}</dd>
          </div>
          <div>
            <dt>Slowest proof</dt>
            <dd>{latency?.max != null ? duration(latency.max) : "Reading"}</dd>
          </div>
          <div>
            <dt>Proof size per chunk</dt>
            <dd>1.27 MB</dd>
          </div>
          <div>
            <dt>User entries proven</dt>
            <dd>{counts.data ? num(counts.data.user_entries) : "Reading"}</dd>
          </div>
        </dl>
        {counts.data && (
          <p className="t-caption">
            Proof times and entries come from chain block {num(counts.data.snapshot_height)}. The
            other numbers on this page are live.
          </p>
        )}
      </div>
    </section>
  );
}

/** Horizontal bars, largest first. A log scale keeps small rollups visible, and every bar prints its value. */
function Bars({
  rows,
  value,
  reference,
  empty,
}: {
  rows: ApiRollupSummaryV1[];
  value: (r: ApiRollupSummaryV1) => number;
  reference: string | undefined;
  empty: string;
}) {
  const sorted = rows
    .map((r) => ({ id: r.rollup_id, n: value(r) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 12);
  const top = sorted[0]?.n ?? 1;
  const log = top > 100;
  const share = (n: number) => (log ? Math.log10(n + 1) / Math.log10(top + 1) : n / top);
  if (rows.length === 0) return <p className="band-reading">Reading</p>;
  if (sorted.length === 0) return <p className="band-reading">{empty}</p>;
  return (
    <div className="card card-pad bars">
      <ul>
        {sorted.map((x) => (
          <li key={x.id}>
            <Link to={rollupPath(x.id)}>
              <span className="bars-name">{x.id}</span>
              <span className="bars-track">
                <span
                  data-own={x.id === reference}
                  style={{ width: `${Math.max(1.5, share(x.n) * 100)}%` }}
                />
              </span>
              <span className="bars-value">{num(x.n)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="t-caption">{log ? "Bar length is on a log scale." : "Bar length is linear."}</p>
    </div>
  );
}
