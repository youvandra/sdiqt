import type { ApiRollupSummaryV1 } from "@sdiqt/protocol";
import { Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api, usePolled } from "../lib/api.ts";
import { SITE, useDocumentTitle } from "../lib/dom.ts";
import { ago, num } from "../lib/format.ts";
import { rollupPath } from "../lib/rollup.ts";

type Show = "all" | "recent" | "wrong" | "idle";

const WEEK = 7 * 86_400_000;
const isRecent = (r: ApiRollupSummaryV1) =>
  r.last_submitted_time !== null && Date.now() - Date.parse(r.last_submitted_time) < WEEK;

/** A directory of every rollup the watchtower found, described only by what it measured. */
export function Ecosystem() {
  useDocumentTitle(`Ecosystem · ${SITE}`);
  const { data, error } = usePolled(api.rollups, "rollups", 30_000);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const all = [...(data?.rollups ?? [])].sort((a, b) => Number(b.batches) - Number(a.batches));
  const own = all.find((r) => r.rollup_id === data?.reference);
  const featured = [own, ...all.filter((r) => r !== own)]
    .filter((r) => r !== undefined)
    .slice(0, 3);
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (r) =>
      r.rollup_id.toLowerCase().includes(q) &&
      (show === "all" ||
        (show === "recent" && isRecent(r)) ||
        (show === "wrong" && Number(r.mismatches_total) > 0) ||
        (show === "idle" && Number(r.batches) === 0)),
  );

  return (
    <section className="page-band" aria-labelledby="eco-title">
      <h1 className="page-title" id="eco-title">
        Ecosystem
      </h1>
      {!data ? (
        <p className="band-reading">
          {error ? "The watchtower is unreachable. This page retries on its own." : "Reading"}
        </p>
      ) : (
        <>
          <div className="eco-head">
            <h2>Our rollup and the two busiest</h2>
            <Link className="text-link" to="/rollups">
              Compare in the explorer
            </Link>
          </div>
          <ul className="eco-grid eco-featured">
            {featured.map((r) => (
              <Card key={r.rollup_id} r={r} own={r === own} />
            ))}
          </ul>
          <div className="eco-head">
            <h2>All rollups</h2>
          </div>
          <div className="eco-tools">
            <label className="search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search rollups"
                aria-label="Search rollups"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              value={show}
              onChange={(e) => setShow(e.target.value as Show)}
              aria-label="Filter rollups"
            >
              <option value="all">All rollups</option>
              <option value="recent">Batch in the last 7 days</option>
              <option value="wrong">Had a wrong root</option>
              <option value="idle">No batches yet</option>
            </select>
            <span className="t-small">
              {num(shown.length)} of {num(all.length)}
            </span>
          </div>
          {shown.length === 0 && <p className="band-reading">No rollup matches.</p>}
          <ul className="eco-grid">
            {shown.map((r) => (
              <Card key={r.rollup_id} r={r} own={r === own} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Card({ r, own }: { r: ApiRollupSummaryV1; own: boolean }) {
  const n = Number(r.batches);
  const wrong = Number(r.mismatches_total);
  return (
    <li>
      <Link className="eco-card" to={rollupPath(r.rollup_id)}>
        <h3>{r.rollup_id}</h3>
        <span className="chips">
          {own && <span className="chip chip-fill">STARK proven</span>}
          {n > 0 ? (
            <span className="chip">Re-executed</span>
          ) : (
            <span className="chip">Waiting</span>
          )}
          {isRecent(r) && <span className="chip">Active</span>}
        </span>
        <p>
          {n === 0
            ? "Registered on diana. No batch posted yet."
            : `${num(n)} ${n === 1 ? "batch" : "batches"}, ${num(r.match)} with matching roots. ${
                wrong > 0
                  ? `${num(r.mismatches_rejected)} of ${num(wrong)} wrong ${wrong === 1 ? "root" : "roots"} rejected.`
                  : "No wrong root found."
              }`}
        </p>
        <span className="t-caption">
          {r.last_submitted_time ? `Last batch ${ago(r.last_submitted_time)}` : "No activity"}
        </span>
      </Link>
    </li>
  );
}
