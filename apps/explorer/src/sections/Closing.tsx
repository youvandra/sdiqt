import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { PROOF_URL, SPECS_URL } from "../lib/links.ts";

/** Two ways deeper, side by side. */
export function More() {
  return (
    <section className="band" aria-labelledby="more-title">
      <h2 className="band-title" id="more-title">
        More from SDIQT
      </h2>
      <div className="more-grid">
        {[
          {
            name: "Evidence",
            body: "Every claim on this site with its diana transaction, recomputed from chain by one script.",
            action: "Read",
            href: PROOF_URL,
          },
          {
            name: "Open specs",
            body: "The bundle, receipt, commitment and sealed-exit formats, with test vectors for your own verifier.",
            action: "Build",
            href: SPECS_URL,
          },
        ].map((m) => (
          <div key={m.name}>
            <div className="more-head">
              <h3>{m.name}</h3>
              <a
                className="btn btn-primary"
                href={m.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${m.action}: ${m.name}`}
              >
                {m.action}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
            <p>{m.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <div className="closing-image" aria-hidden="true" />
      <h2 className="band-title band-title-lg" id="closing-title">
        SDIQT is live on testnet
      </h2>
      <p>Verify a batch, bridge in, bring your rollup.</p>
      <Link to="/#start" className="btn btn-accent btn-lg">
        Start here
      </Link>
    </section>
  );
}
