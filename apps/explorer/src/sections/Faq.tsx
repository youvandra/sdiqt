import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { DOCS_URL, LIMITS_URL } from "../lib/links.ts";

const QUESTIONS: { q: string; a: ReactNode; id?: string }[] = [
  {
    q: "What is SDIQT?",
    a: "A rollup on QoreChain and the check layer around it. The rollup, sdiqt-1, moves QOR with post-quantum signatures and proves every batch with a STARK. The watchtower re-executes the other qledger-v1 rollups on the diana testnet.",
  },
  {
    q: "Is it live?",
    a: "On testnet. sdiqt-1 has run on qorechain-diana since 25 Nov 2026. The status at the top of this page turns to idle when it has posted no batch for a day. There is no mainnet deployment, and testnet QOR has no value.",
  },
  {
    q: "How does it settle?",
    a: "Optimistically, on QoreChain. A batch turns final when its one-hour challenge window closes without an upheld fraud proof. The STARK is checked off chain, by the watchtower and by your browser.",
  },
  {
    q: "Can I deploy contracts on it?",
    a: "Not today. sdiqt-1 runs qledger-v1, a payments ledger with deposits, transfers and withdrawals.",
  },
  {
    q: "What is the gas token?",
    a: "QOR. You pay QoreChain gas when you post an entry to the rollup's inbox.",
  },
  {
    q: "How do I move QOR in and out?",
    a: (
      <>
        With the CLI today. The <Link to="/bridge">bridge page</Link> writes the exact commands for
        your amount. A withdrawal pays out after its batch is final.
      </>
    ),
  },
  {
    q: "I run a qledger rollup. How do I get covered?",
    a: "Post batches to diana with based sequencing. The watchtower finds the rollup from chain data and starts to re-execute it, with no registration. STARK proofs run on sdiqt-1 only.",
  },
  {
    q: "What are the limits today?",
    id: "security",
    a: (
      <>
        <ul>
          <li>
            QoreChain does not check the STARK, so settlement keeps the trust model of an optimistic
            rollup.
          </li>
          <li>One machine makes the proofs. A slow proof shows as Unproven until it lands.</li>
          <li>
            sdiqt.xyz relays chain data. Receipts are signed, so you can check them without trusting
            the relay.
          </li>
          <li>
            An independent challenger rejected the staged wrong root. Our own on-chain challenge
            comes next.
          </li>
        </ul>
        <a href={LIMITS_URL} target="_blank" rel="noreferrer">
          Read every limit
        </a>
      </>
    ),
  },
];

export function Faq() {
  return (
    <section className="band faq" aria-labelledby="faq-title">
      <h2 className="band-title" id="faq-title">
        FAQ
      </h2>
      <div className="faq-grid">
        <div className="faq-intro">
          <h3 className="split-title split-title-sm">New to SDIQT?</h3>
          <p>
            Short answers on what it is, how it settles and where the guarantee ends. The docs carry
            the specs, the threat model and the evidence.
          </p>
          <a className="btn btn-accent" href={DOCS_URL} target="_blank" rel="noreferrer">
            Read the docs
          </a>
        </div>
        <div className="faq-list">
          {QUESTIONS.map((f, i) => (
            <details key={f.q} id={f.id} open={i === 0}>
              <summary>
                {f.q}
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="faq-answer">{f.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
