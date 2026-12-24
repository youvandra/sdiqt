import type { ApiRollupListV1 } from "@sdiqt/protocol";
import { Link } from "react-router";
import { Status } from "../components/Ui.tsx";
import type { Polled } from "../lib/api.ts";
import type { Fleet } from "../lib/fleet.ts";
import { ago, axis, type BatchRow, entries, num, SETTLEMENT, shortHash } from "../lib/format.ts";
import { rollupPath } from "../lib/rollup.ts";
import { totalsOf } from "../lib/totals.ts";

const SHOWN = 8;

interface Item {
  rollup: string;
  row: BatchRow;
}

/** Does a batch match the search: rollup id, "#12" or "12", or a tx hash prefix. */
function hit(it: Item, q: string): boolean {
  if (q === "") return true;
  const n = q.replace(/^#/, "");
  return (
    it.rollup.toLowerCase().includes(q) ||
    (/^[0-9]+$/.test(n) && it.row.batch_index === n) ||
    (q.length >= 4 && it.row.submit_tx.toLowerCase().startsWith(q))
  );
}

/** Three columns: newest batches, the rollups that posted last, and wrong roots. */
export function Feeds({
  list,
  fleet,
  query,
  error,
}: {
  list: ApiRollupListV1 | undefined;
  fleet: Polled<Fleet>;
  query: string;
  error: string | undefined;
}) {
  const q = query.trim().toLowerCase();
  const totals = totalsOf(list);
  const reference = list?.reference;
  const items: Item[] = [];
  for (const [rollup, rows] of fleet.data?.byRollup ?? [])
    for (const row of rows) items.push({ rollup, row });
  const time = (iso: string | null) => (iso ? Date.parse(iso) : 0);
  const batches = items
    .filter((it) => hit(it, q))
    .sort((a, b) => time(b.row.submitted_time) - time(a.row.submitted_time))
    .slice(0, SHOWN);
  const named = (list?.rollups ?? []).filter(
    (r) => /^#?[0-9]+$/.test(q) || q.length >= 16 || r.rollup_id.toLowerCase().includes(q),
  );
  const latest = [...named]
    .filter((r) => r.last_submitted_time)
    .sort((a, b) => time(b.last_submitted_time) - time(a.last_submitted_time))
    .slice(0, SHOWN);
  const wrong = [...named]
    .filter((r) => r.last_mismatch)
    .sort((a, b) => Number(b.mismatches_total) - Number(a.mismatches_total))
    .slice(0, SHOWN);
  const fleetReady = fleet.data !== undefined && list !== undefined;
  const waiting = error && !list ? "Unavailable right now." : "Reading";

  return (
    <div className="feeds">
      <div className="feed-col">
        <div className="feed-head">
          <h2>Batches</h2>
          <span>{totals ? num(totals.batches) : ""}</span>
        </div>
        {batches.length === 0 && (
          <p className="t-small">
            {fleetReady
              ? "No batch matches."
              : fleet.error && list
                ? "Unavailable right now."
                : waiting}
          </p>
        )}
        <ul aria-label="Newest batches">
          {batches.map(({ rollup, row }) => {
            const s = SETTLEMENT[row.settlement];
            const v = axis(rollup === reference ? "stark" : "reexec").of(row.validity);
            return (
              <li key={`${rollup}:${row.batch_index}:${row.submit_tx}`}>
                <Link to={rollupPath(rollup, row.batch_index)}>
                  <span className="feed-main">
                    {rollup} #{row.batch_index}
                  </span>
                  <span className="t-caption">
                    {row.submitted_time ? ago(row.submitted_time) : "Time unknown"}
                  </span>
                  <span className="t-caption">
                    {shortHash(row.submit_tx, 6, 4)}, {entries(row.inbox_from, row.inbox_end)}
                  </span>
                  <span className="feed-state">
                    <Status tone={v.tone} label={v.label} hint={v.hint} quiet />
                    <Status tone={s.tone} label={s.label} hint={s.hint} quiet />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="feed-col">
        <div className="feed-head">
          <h2>Last to post</h2>
          <Link className="text-link" to="/ecosystem">
            View all
          </Link>
        </div>
        {latest.length === 0 && <p className="t-small">{list ? "No rollup matches." : waiting}</p>}
        <ul aria-label="Last to post">
          {latest.map((r) => (
            <li key={r.rollup_id}>
              <Link to={rollupPath(r.rollup_id)}>
                <span className="feed-main">{r.rollup_id}</span>
                <span className="t-caption">
                  {r.last_submitted_time ? ago(r.last_submitted_time) : ""}
                </span>
                <span className="t-caption">
                  {num(r.batches)} {r.batches === "1" ? "batch" : "batches"}
                </span>
                <span className="t-caption">
                  {num(r.match)} of {num(r.batches)} match
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="feed-col">
        <div className="feed-head">
          <h2>Wrong roots</h2>
          <span>{totals ? num(totals.wrong) : ""}</span>
        </div>
        {wrong.length === 0 && (
          <p className="t-small">{list ? "No wrong root matches." : waiting}</p>
        )}
        <ul aria-label="Wrong roots">
          {wrong.map((r) => {
            const m = r.last_mismatch;
            if (!m) return null;
            const s = SETTLEMENT[m.settlement];
            return (
              <li key={r.rollup_id}>
                <Link to={rollupPath(r.rollup_id, m.batch_index)}>
                  <span className="feed-main">{r.rollup_id}</span>
                  <span className="t-caption">{num(r.mismatches_total)} found</span>
                  <span className="t-caption">Latest in batch {m.batch_index}</span>
                  <Status tone={s.tone} label={s.label} hint={s.hint} quiet />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
