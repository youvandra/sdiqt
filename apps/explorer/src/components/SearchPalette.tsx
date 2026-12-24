import { CornerDownLeft, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api, REFERENCE_ROLLUP, usePolled } from "../lib/api.ts";
import { trapTab } from "../lib/dom.ts";
import { useFleet } from "../lib/fleet.ts";
import { num } from "../lib/format.ts";
import { rollupPath } from "../lib/rollup.ts";
import { type Hit, searchHits } from "../lib/search.ts";

/** ⌘K search over pages, rollups, batch numbers and submit transactions. */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = usePolled(api.rollups, "rollups", 60_000);

  const isHash = /^[0-9a-f]{6,64}$/i.test(query.trim());
  // Batch lists are large, so they load only once a transaction hash is typed.
  const [needFleet, setNeedFleet] = useState(false);
  useEffect(() => {
    if (isHash) setNeedFleet(true);
  }, [isHash]);
  const fleet = useFleet(needFleet ? list.data : undefined);

  const hits = useMemo(() => {
    const found: Hit[] = searchHits(query, list.data?.rollups ?? [], REFERENCE_ROLLUP);
    if (isHash) {
      const q = query.trim().toLowerCase();
      for (const [id, rows] of fleet.data?.byRollup ?? [])
        for (const r of rows)
          if (r.submit_tx.toLowerCase().startsWith(q))
            found.push({
              label: `${id} batch ${num(r.batch_index)}`,
              kind: "Transaction",
              to: rollupPath(id, r.batch_index),
            });
    }
    return found.slice(0, 9);
  }, [query, list.data, fleet.data, isHash]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    input.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      before?.focus();
    };
  }, []);

  const sel = Math.min(at, Math.max(0, hits.length - 1));
  const go = (h: Hit | undefined) => {
    if (!h) return;
    onClose();
    navigate(h.to);
  };
  const readingHash = isHash && !(fleet.data && fleet.data.byRollup.size > 0) && !fleet.error;

  return (
    <div className="palette-root">
      <button type="button" className="palette-back" onClick={onClose} aria-label="Close search" />
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        ref={box}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          else if (e.key === "ArrowDown") {
            e.preventDefault();
            setAt(Math.min(sel + 1, hits.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setAt(Math.max(sel - 1, 0));
          } else if (e.key === "Enter" && e.target === input.current) go(hits[sel]);
          else if (box.current) trapTab(box.current, e.nativeEvent);
        }}
      >
        <label className="palette-input">
          <Search size={18} aria-hidden="true" />
          <input
            ref={input}
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="Rollup, batch number or transaction hash"
            aria-label="Search rollups, batches and pages"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setAt(0);
            }}
          />
          <kbd>Esc</kbd>
        </label>
        <ul className="palette-list" aria-label="Search results">
          {hits.map((h, i) => (
            <li key={`${h.kind}:${h.to}`}>
              <button
                type="button"
                data-selected={i === sel}
                onMouseEnter={() => setAt(i)}
                onClick={() => go(h)}
              >
                <span className="t-small-strong">{h.label}</span>
                <span className="mono-label">{h.kind}</span>
                {i === sel && <CornerDownLeft size={14} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
        {hits.length === 0 && (
          <p className="palette-empty t-small" aria-live="polite">
            {readingHash
              ? "Reading every batch"
              : "Nothing matches. Try a rollup name, a batch number or the start of a transaction hash."}
          </p>
        )}
      </div>
    </div>
  );
}
