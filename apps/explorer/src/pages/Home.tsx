import { useCallback } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { api, REFERENCE_ROLLUP, usePolled } from "../lib/api.ts";
import { SITE, useDocumentTitle } from "../lib/dom.ts";
import { rollupPath } from "../lib/rollup.ts";
import { Closing, More } from "../sections/Closing.tsx";
import { Depth } from "../sections/Depth.tsx";
import { Faq } from "../sections/Faq.tsx";
import { Hero } from "../sections/Hero.tsx";
import { Lane } from "../sections/Lane.tsx";
import { Start } from "../sections/Start.tsx";
import { ValueFlow } from "../sections/ValueFlow.tsx";

/** Landing: what the layer is, what it shows, and how to start. */
export function Home() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  useDocumentTitle(`${SITE} · Provable rollups on QoreChain`);
  const health = usePolled(api.health, "health");
  const batches = usePolled(api.batches, "batches", 30_000);
  const rollups = usePolled(api.rollups, "rollups", 30_000);
  const counts = usePolled(api.counts, "counts", 60_000);
  const { hash } = useLocation();
  const onVerify = useCallback(
    (i: string) => navigate(rollupPath(REFERENCE_ROLLUP, i, true)),
    [navigate],
  );

  // Links from before the multi-rollup explorer: `/?batch=N` was a sdiqt-1 batch.
  const legacy = params.get("batch");
  // The rollup list moved from `/#rollups` to its own page.
  if (hash === "#rollups") return <Navigate to="/rollups" replace />;
  if (legacy !== null)
    return (
      <Navigate to={rollupPath(REFERENCE_ROLLUP, legacy, params.get("verify") === "1")} replace />
    );

  return (
    <>
      <Hero
        health={health.data}
        failed={health.error !== undefined}
        lastBatch={batches.data ? (batches.data.batches.at(-1)?.submitted_time ?? null) : undefined}
      />
      <Lane
        counts={counts.data ?? null}
        windowS={Number(health.data?.challenge_window_s ?? 3600)}
      />
      <ValueFlow list={rollups.data} />
      <Depth />
      <Start
        rows={batches.data?.batches ?? []}
        list={rollups.data}
        counts={counts.data ?? null}
        onVerify={onVerify}
      />
      <More />
      <Faq />
      <Closing />
    </>
  );
}
