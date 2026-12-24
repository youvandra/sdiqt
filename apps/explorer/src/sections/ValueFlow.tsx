import type { ApiRollupListV1 } from "@sdiqt/protocol";
import { Link } from "react-router";
import { LogoGlyph } from "../components/Logo.tsx";
import { num } from "../lib/format.ts";
import { rollupPath } from "../lib/rollup.ts";
import { largest, totalsOf } from "../lib/totals.ts";

const HUB = { x: 600, y: 210, r: 62 };

/** A ribbon between two points, flat at both ends. */
const ribbon = (x1: number, y1: number, x2: number, y2: number) => {
  const m = (x1 + x2) / 2;
  return `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
};

/** Every rollup's batches run through one check; what comes out the other side. */
export function ValueFlow({ list }: { list: ApiRollupListV1 | undefined }) {
  const totals = totalsOf(list);
  const { top, restCount, restBatches } = largest(list, 4);
  const sources = [
    ...top.map((r) => ({
      id: r.rollup_id,
      label: r.rollup_id,
      batches: Number(r.batches),
      to: rollupPath(r.rollup_id),
    })),
    ...(restCount > 0
      ? [
          {
            id: "rest",
            label: `${num(restCount)} more rollups`,
            batches: restBatches,
            to: "/ecosystem",
          },
        ]
      : []),
  ];
  // Width follows the logarithm: the largest rollup has thousands of times the smallest.
  const width = (n: number) => 5 + Math.log10(Math.max(1, n)) * 6;
  const outs = totals
    ? [
        { label: "Roots match", value: totals.match, tone: "ok" },
        { label: "Final on QoreChain", value: totals.final, tone: "main" },
        { label: "Wrong roots rejected", value: totals.wrongRejected, tone: "bad" },
      ]
    : [];
  const sy = (i: number) => 50 + i * (320 / Math.max(1, sources.length - 1));
  const oy = (i: number) => 90 + i * 120;

  return (
    <section className="band" aria-labelledby="flow-title">
      <div className="band-head">
        <h2 className="band-title" id="flow-title">
          One check for every rollup
        </h2>
        <p>
          The inbox is public, so a rollup needs no integration. The watchtower finds it,
          re-executes each batch and signs a post-quantum receipt.
        </p>
      </div>

      {totals ? (
        <>
          <svg
            className="vflow"
            viewBox="0 0 1080 420"
            role="img"
            aria-label={`${num(totals.batches)} batches from ${num(totals.active)} rollups checked by SDIQT: ${num(totals.match)} match, ${num(totals.wrongRejected)} of ${num(totals.wrong)} wrong roots rejected by QoreChain`}
          >
            <defs>
              {/* In user space: a level ribbon has no height, so a bounding-box gradient would not paint. */}
              <linearGradient id="vf-in" gradientUnits="userSpaceOnUse" x1="250" x2={HUB.x}>
                <stop offset="0" stopColor="#fa8039" stopOpacity="0.75" />
                <stop offset="0.12" stopColor="#fa8039" stopOpacity="0.22" />
                <stop offset="1" stopColor="#fa8039" stopOpacity="0.6" />
              </linearGradient>
              <radialGradient id="vf-glow">
                <stop offset="0" stopColor="#fa8039" stopOpacity="0.4" />
                <stop offset="1" stopColor="#fa8039" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx={HUB.x} cy={HUB.y} r="190" fill="url(#vf-glow)" />
            {sources.map((s, i) => {
              const d = ribbon(250, sy(i), HUB.x, HUB.y + (i - (sources.length - 1) / 2) * 15);
              return (
                <g key={s.id}>
                  <path d={d} className="vflow-in" strokeWidth={width(s.batches)} />
                  <circle r="2.5" className="vflow-dot">
                    <animateMotion
                      dur={`${5 + i}s`}
                      begin={`${-i * 1.3}s`}
                      repeatCount="indefinite"
                      path={d}
                    />
                  </circle>
                  <text x="234" y={sy(i) - 2} textAnchor="end" className="vflow-name">
                    {s.label}
                  </text>
                  <text x="234" y={sy(i) + 15} textAnchor="end" className="vflow-sub">
                    {num(s.batches)} batches
                  </text>
                </g>
              );
            })}
            {outs.map((o, i) => {
              const d = ribbon(HUB.x, HUB.y + (i - 1) * 24, 850, oy(i));
              return (
                <g key={o.label} data-tone={o.tone}>
                  <path d={d} className="vflow-out" strokeWidth={width(o.value)} />
                  <circle r="2.5" className="vflow-dot">
                    <animateMotion
                      dur={`${4 + i}s`}
                      begin={`${-i}s`}
                      repeatCount="indefinite"
                      path={d}
                    />
                  </circle>
                  <text x="868" y={oy(i) - 2} className="vflow-value">
                    {num(o.value)}
                  </text>
                  <text x="868" y={oy(i) + 18} className="vflow-sub">
                    {o.label}
                  </text>
                </g>
              );
            })}
            <circle cx={HUB.x} cy={HUB.y} r={HUB.r + 12} className="vflow-ring" />
            <circle cx={HUB.x} cy={HUB.y} r={HUB.r} className="vflow-hub" />
            <g transform={`translate(${HUB.x - 25} ${HUB.y - 25}) scale(2.5)`} color="#fff">
              <LogoGlyph />
            </g>
            <text x={HUB.x} y={HUB.y + 104} textAnchor="middle" className="vflow-name">
              SDIQT watchtower
            </text>
          </svg>
          <ul className="vflow-list" aria-label="Largest sources">
            {sources.map((s) => (
              <li key={s.id}>
                <Link to={s.to}>
                  <span>{s.label}</span>
                  <span className="mono-label">{num(s.batches)} batches</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="band-reading">Reading every rollup</p>
      )}

      <div className="split split-top">
        <div>
          <h3 className="split-title split-title-sm">What every batch gets</h3>
          <dl className="ledger">
            <div>
              <dt>{totals ? num(totals.batches) : "Reading"}</dt>
              <dd>
                Re-executed from chain data across {totals ? num(totals.rollups) : "all"} rollups
              </dd>
            </div>
            <div>
              <dt>{totals ? `${num(totals.wrongRejected)}/${num(totals.wrong)}` : "Reading"}</dt>
              <dd>Wrong roots that QoreChain went on to reject</dd>
            </div>
            <div>
              <dt>{totals ? num(totals.proven) : "Reading"}</dt>
              <dd>Batches on sdiqt-1 that also carry a STARK</dd>
            </div>
          </dl>
        </div>
        <div>
          <h3 className="split-title split-title-sm">More rollups, more QoreChain</h3>
          <dl className="ledger ledger-text">
            <div>
              <dt>QoreChain</dt>
              <dd>Orders the entries, holds the deposits and settles each batch.</dd>
            </div>
            <div>
              <dt>SDIQT</dt>
              <dd>
                Shows that the execution was right, with evidence that outlives the chain's own
                records.
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
