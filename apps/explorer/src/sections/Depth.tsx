const CX = 540;
const CY = 430;

/** Rings from the chain's own answer outwards to what only a proof can show. */
const LAYERS = [
  {
    r: 92,
    at: 62,
    side: "right",
    title: "Final or rejected",
    sub: "What the batch record says",
    own: false,
  },
  {
    r: 172,
    at: 148,
    side: "left",
    title: "Every root re-executed",
    sub: "State, withdrawals and data",
    own: true,
  },
  {
    r: 256,
    at: 38,
    side: "right",
    title: "Every user signature",
    sub: "ML-DSA-44, checked in the proof",
    own: true,
  },
  {
    r: 338,
    at: 126,
    side: "left",
    title: "After the chain prunes",
    sub: "Proof and receipt still verify",
    own: true,
  },
] as const;

const point = (r: number, deg: number) => ({
  x: CX + r * Math.cos((deg * Math.PI) / 180),
  y: CY - r * Math.sin((deg * Math.PI) / 180),
});

const BUILT_WITH = [
  { name: "QoreChain RDK", role: "Rollup kit and fraud check" },
  { name: "SP1", role: "STARK prover" },
  { name: "noble", role: "ML-DSA signatures" },
  { name: "QoreSeal", role: "ML-KEM sealing" },
];

export function Depth() {
  return (
    <section className="band" aria-labelledby="depth-title">
      <div className="band-head">
        <h2 className="band-title" id="depth-title">
          See past the settlement
        </h2>
        <p>A settled batch has an outcome. A proven batch shows the execution behind it.</p>
        <div className="keys">
          <span data-own="false">QoreChain records the outcome</span>
          <span data-own="true">SDIQT shows the rest</span>
        </div>
      </div>

      <svg
        className="depth"
        viewBox="-70 60 1220 410"
        role="img"
        aria-label="Four rings around a batch: its settlement, its re-executed roots, its user signatures, and its proof after the chain prunes the record"
      >
        <defs>
          <radialGradient id="dp-fill" cx={CX} cy={CY} r="338" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fa8039" stopOpacity="0.34" />
            <stop offset="1" stopColor="#fa8039" stopOpacity="0.03" />
          </radialGradient>
          <linearGradient id="dp-sweep" x1="0" x2="1">
            <stop offset="0" stopColor="#fa8039" stopOpacity="0" />
            <stop offset="1" stopColor="#fa8039" stopOpacity="0.4" />
          </linearGradient>
          <clipPath id="dp-clip">
            <rect x="0" y="0" width="1080" height={CY} />
          </clipPath>
        </defs>
        <g clipPath="url(#dp-clip)">
          {[...LAYERS].reverse().map((l) => (
            <circle key={l.r} cx={CX} cy={CY} r={l.r} className="depth-ring" data-own={l.own} />
          ))}
          <path
            className="depth-sweep"
            d={`M${CX} ${CY}L${CX + 338} ${CY}A338 338 0 0 0 ${point(338, 24).x} ${point(338, 24).y}Z`}
            fill="url(#dp-sweep)"
          />
        </g>
        {LAYERS.map((l) => {
          const p = point(l.r, l.at);
          const x = l.side === "left" ? 180 : 900;
          return (
            <g key={l.title} className="depth-label" data-own={l.own}>
              <line x1={p.x} y1={p.y} x2={l.side === "left" ? x + 10 : x - 10} y2={p.y} />
              <circle cx={p.x} cy={p.y} r="4.5" />
              <text x={x} y={p.y - 2} textAnchor={l.side === "left" ? "end" : "start"}>
                {l.title}
              </text>
              <text
                x={x}
                y={p.y + 16}
                textAnchor={l.side === "left" ? "end" : "start"}
                className="depth-sub"
              >
                {l.sub}
              </text>
            </g>
          );
        })}
        <circle cx={CX} cy={CY} r="6" className="depth-core" />
        <text x={CX} y={CY + 28} textAnchor="middle" className="depth-base">
          One batch
        </text>
      </svg>
      <ol className="depth-list" aria-hidden="true">
        {LAYERS.map((l) => (
          <li key={l.title} data-own={l.own}>
            <span>{l.title}</span>
            <span className="mono-label">{l.sub}</span>
          </li>
        ))}
      </ol>

      <div className="trio">
        <div>
          <h3>Built only from hashes</h3>
          <p>
            No pairings and no trusted setup. The pairing-based SNARKs already on QoreChain fall to
            a large quantum computer.
          </p>
        </div>
        <div>
          <h3>Post-quantum at every key</h3>
          <p>
            ML-DSA-44 for entries, ML-DSA-87 for batches and receipts, ML-KEM-1024 for sealed exits.
          </p>
        </div>
        <div>
          <h3>Verified on your own device</h3>
          <p>
            The same open verifier runs in a browser and in a CLI, so the answer comes from your
            machine.
          </p>
        </div>
      </div>

      <div className="stack-row">
        <h3>Built with</h3>
        <ul>
          {BUILT_WITH.map((b) => (
            <li key={b.name}>
              <span>{b.name}</span>
              <span className="mono-label">{b.role}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
