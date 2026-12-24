import type { ApiRollupListV1, CountsV1 } from "@sdiqt/protocol";
import { ArrowRight, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { BatchRow } from "../lib/format.ts";
import { num } from "../lib/format.ts";
import { DOCS_URL, REPO_URL } from "../lib/links.ts";
import { totalsOf } from "../lib/totals.ts";

const QUICK_START = `git clone ${REPO_URL} && cd sdiqt
cargo install --locked --path crates/sdiqt-verify
sdiqt-verify bundle vectors/bundles/rdk-v328-e2e/batch-1-FACE91C06DA7`;

/** Four steps from a first look to a first withdrawal, then the live totals. */
export function Start({
  rows,
  list,
  counts,
  onVerify,
}: {
  rows: BatchRow[];
  list: ApiRollupListV1 | undefined;
  counts: CountsV1 | null;
  onVerify: (index: string) => void;
}) {
  const latest = [...rows].reverse().find((r) => r.validity === "proven");
  const totals = totalsOf(list);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(QUICK_START);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the commands below stay selectable.
    }
  };

  return (
    <section className="band" id="start" aria-labelledby="start-title">
      <div className="band-head">
        <span className="pill" data-tone="ok">
          <span className="dot" aria-hidden="true" />
          Open testnet
        </span>
        <h2 className="band-title" id="start-title">
          From first look to first withdrawal
        </h2>
        <p>
          Start in the browser with nothing installed. The commands use Node, pnpm and Rust, and all
          of it is open source under Apache-2.0.
        </p>
        <a className="btn btn-accent" href={DOCS_URL} target="_blank" rel="noreferrer">
          Read the docs
        </a>
      </div>

      <ol className="steps" id="verify">
        <li>
          <span className="mono-label">01</span>
          <h3>Verify a proof</h3>
          <p>
            Download the newest proven batch, check it here, then flip one byte and see it fail.
          </p>
          <button
            type="button"
            className="text-link"
            disabled={!latest}
            onClick={() => latest && onVerify(latest.batch_index)}
          >
            {latest ? `Verify batch ${latest.batch_index}` : "Waiting for a proven batch"}
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </li>
        <li>
          <span className="mono-label">02</span>
          <h3>Bridge in</h3>
          <p>Move testnet QOR into sdiqt-1 with commands written for your amount.</p>
          <Link className="text-link" to="/bridge">
            Open the bridge <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <span className="mono-label">03</span>
          <h3>Run the verifier</h3>
          <p>Three commands check a real batch from another team's rollup on your machine.</p>
          <button type="button" className="text-link" onClick={copy}>
            {copied ? "Copied" : "Copy the commands"}
            {copied ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
          </button>
        </li>
        <li>
          <span className="mono-label">04</span>
          <h3>Explore</h3>
          <p>Follow every batch, root and receipt on every watched rollup.</p>
          <Link className="text-link" to="/rollups">
            Open the explorer <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </li>
      </ol>
      <pre className="cmd start-cmd">{QUICK_START}</pre>

      <dl className="totals">
        <div>
          <dt>Batches checked</dt>
          <dd>{totals ? num(totals.batches) : "Reading"}</dd>
        </div>
        <div>
          <dt>Rollups watched</dt>
          <dd>{totals ? num(totals.rollups) : "Reading"}</dd>
        </div>
        <div>
          <dt>Batches proven</dt>
          <dd>{totals ? num(totals.proven) : "Reading"}</dd>
        </div>
        <div>
          <dt>Withdrawals paid</dt>
          <dd>{counts ? num(counts.withdrawals) : "Reading"}</dd>
        </div>
      </dl>
    </section>
  );
}
