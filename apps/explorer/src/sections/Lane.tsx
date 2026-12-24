import type { CountsV1 } from "@sdiqt/protocol";
import { Link } from "react-router";
import { duration } from "../lib/format.ts";

/** What the rollup is, then how early a batch is checkable next to its settlement. */
export function Lane({ counts, windowS }: { counts: CountsV1 | null; windowS: number }) {
  const median = counts?.proof_latency_s.median ?? undefined;
  const max = counts?.proof_latency_s.max ?? undefined;
  const cells = median ? Math.max(2, Math.floor(windowS / median)) : 26;
  return (
    <section className="band" id="how-it-works" aria-labelledby="lane-title">
      <div className="band-head">
        <h2 className="band-title band-title-lg" id="lane-title">
          The proven lane for QoreChain
        </h2>
        <p>
          SDIQT runs sdiqt-1, a rollup that settles to QoreChain and gives every batch a hash-based
          STARK proof. Its watchtower re-executes the other qledger rollups too.
        </p>
        <Link to="/rollups" className="btn btn-accent">
          Explore
        </Link>
      </div>

      <div className="split">
        <div className="split-text">
          <h3 className="split-title">Checkable minutes after it lands</h3>
          <p>
            QoreChain finalizes a batch when its challenge window closes. The proof arrives long
            before that, and your browser checks it in milliseconds.
          </p>
          <dl className="facts">
            <div>
              <dt>Median time to proof</dt>
              <dd>{median ? duration(median) : "Reading"}</dd>
            </div>
            <div>
              <dt>Challenge window</dt>
              <dd>{duration(windowS)}</dd>
            </div>
            <div>
              <dt>Browser check</dt>
              <dd>30 to 62 ms</dd>
            </div>
          </dl>
        </div>
        <div className="lanes">
          <LaneRow
            name="SDIQT proof"
            note="Hash-based STARK, no trusted setup"
            value={median ? `~${duration(median)}` : "Reading"}
            side="after the batch"
            cells={cells}
            filled={1}
            tone="accent"
          />
          <LaneRow
            name="QoreChain settlement"
            note="Optimistic, open to a fraud proof"
            value={duration(windowS)}
            side="after the batch"
            cells={cells}
            filled={cells}
            tone="muted"
          />
          <p className="lanes-note">
            {max
              ? `Each cell is one median proof time. Proofs run on a single machine today, and the slowest took ${duration(max)}.`
              : "Each cell is one median proof time."}
          </p>
        </div>
      </div>

      <div className="split">
        <div className="split-text">
          <h3 className="split-title split-title-sm">Native to QoreChain</h3>
          <p>
            Entries, batches and proof commitments all sit in the rollup's public inbox on
            QoreChain, so anyone can rebuild the state from chain data.
          </p>
        </div>
        <ol className="phases">
          {[
            ["Live", "Deposits and withdrawals in QOR"],
            ["Live", "A STARK for every sdiqt-1 batch"],
            ["Live", "Sealed exits with ML-KEM-1024"],
            ["Next", "The watchtower's own on-chain challenge"],
          ].map(([when, what]) => (
            <li key={what} data-live={when === "Live"}>
              <span className="mono-label">{when}</span>
              <span>{what}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LaneRow(p: {
  name: string;
  note: string;
  value: string;
  side: string;
  cells: number;
  filled: number;
  tone: "accent" | "muted";
}) {
  return (
    <div className="lane" data-tone={p.tone}>
      <div className="lane-head">
        <span>{p.name}</span>
        <span className="lane-value">{p.value}</span>
        <span className="mono-label">{p.note}</span>
        <span className="mono-label">{p.side}</span>
      </div>
      <div className="lane-cells" aria-hidden="true">
        {Array.from({ length: p.cells }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative cells
          <span key={i} data-on={i < p.filled} style={{ animationDelay: `${i * 40}ms` }} />
        ))}
      </div>
    </div>
  );
}
