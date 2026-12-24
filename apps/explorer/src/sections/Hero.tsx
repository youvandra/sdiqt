import type { ApiHealthV1 } from "@sdiqt/protocol";
import { Link } from "react-router";
import { ProofField } from "../components/ProofField.tsx";

/** Full-height opening: network state, the promise, one action. */
export function Hero({
  health,
  error,
}: {
  health: ApiHealthV1 | undefined;
  error: string | undefined;
}) {
  const [tone, label] = health
    ? health.status === "ok"
      ? (["ok", "Testnet live"] as const)
      : (["accent", "Watchtower behind"] as const)
    : error
      ? (["bad", "Watchtower unreachable"] as const)
      : (["wait", "Reading the network"] as const);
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
