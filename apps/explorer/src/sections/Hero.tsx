import type { ApiHealthV1 } from "@sdiqt/protocol";
import { Link } from "react-router";
import { ProofField } from "../components/ProofField.tsx";
import { networkStatus } from "../lib/status.ts";

/** Full-height opening: network state, the promise, one action. */
export function Hero(p: {
  health: ApiHealthV1 | undefined;
  failed: boolean;
  /** Time of the newest sdiqt-1 batch; undefined while it loads. */
  lastBatch: string | null | undefined;
}) {
  const { tone, label } = networkStatus(p);
  return (
    <section className="hero" aria-labelledby="hero-title">
      <ProofField horizon={0.65} />
      <div className="hero-copy">
        <span className="pill" data-tone={tone}>
          <span className="dot" aria-hidden="true" />
          {label}
        </span>
        <h1 className="hero-heading" id="hero-title">
          Provable rollups
          <br />
          on QoreChain
        </h1>
        <Link to="/#start" className="btn btn-accent btn-lg">
          Get started
        </Link>
      </div>
    </section>
  );
}
