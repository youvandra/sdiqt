import { Search } from "lucide-react";
import { useState } from "react";
import { api, usePolled } from "../lib/api.ts";
import { SITE, useDocumentTitle } from "../lib/dom.ts";
import { useFleet } from "../lib/fleet.ts";
import { Feeds } from "../sections/Feeds.tsx";
import { RollupTable } from "../sections/Rollups.tsx";

/** The explorer: search, three live columns, then every rollup in one table. */
export function Explorer() {
  useDocumentTitle(`Explorer · ${SITE}`);
  const rollups = usePolled(api.rollups, "rollups", 30_000);
  const fleet = useFleet(rollups.data);
  const [query, setQuery] = useState("");
  const q = query.trim();

  return (
    <section className="page-band" aria-labelledby="explorer-title">
      <h1 className="page-title" id="explorer-title">
        SDIQT explorer
      </h1>
      <label className="search explorer-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          placeholder="Filter by rollup, batch number or transaction hash"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Filter rollups and batches"
        />
      </label>
      <Feeds list={rollups.data} fleet={fleet} query={query} error={rollups.error} />
      <div className="stats-block" id="rollups">
        <h2>All rollups</h2>
        <RollupTable
          list={rollups.data}
          fleet={fleet}
          loading={rollups.loading}
          error={rollups.error}
          query={/^#?[0-9]+$/.test(q) || q.length >= 16 ? "" : query}
        />
      </div>
    </section>
  );
}
