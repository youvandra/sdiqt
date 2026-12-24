import { ArrowDownUp, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { LogoGlyph } from "../components/Logo.tsx";
import { Hash } from "../components/Ui.tsx";
import { api, usePolled } from "../lib/api.ts";
import { type BridgeStep, bridgeSteps, type Direction, isAddress, toUqor } from "../lib/bridge.ts";
import { SITE, useDocumentTitle } from "../lib/dom.ts";
import { ago, duration } from "../lib/format.ts";
import { CHAIN_NOTE, REPO_URL, txUrl } from "../lib/links.ts";
import { idleDays } from "../lib/status.ts";

/** Withdrawals sdiqt-1 has paid, from PROOF.md. */
const PAID = [
  {
    amount: "2 QOR",
    how: "Signed withdrawal, batch 3",
    batch: "3",
    tx: "D4E2A450F041A503B15C6B971C37ABF119F61F3C32DF9D1457FFF6C17D954619",
  },
  {
    amount: "2.5 QOR",
    how: "Sealed exit, batch 5",
    batch: "5",
    tx: "E9C47252AEF6E76E98B240A48757E9A397AEC734A42941501D312F384EEC3F3E",
  },
];

/**
 * Moves QOR between QoreChain and sdiqt-1. Rollup keys are ML-DSA-44, which no
 * browser wallet signs with, so the page writes the CLI commands and never
 * asks for a key.
 */
export function Bridge() {
  useDocumentTitle(`Bridge · ${SITE}`);
  const [dir, setDir] = useState<Direction>("deposit");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [shown, setShown] = useState(false);
  const [tried, setTried] = useState(false);
  const health = usePolled(api.health, "health", 30_000);
  const list = usePolled(api.batches, "batches", 30_000);

  const uqor = toUqor(amount);
  const needsTo = dir === "withdraw";
  const okTo = !needsTo || isAddress(recipient);
  const ready = uqor !== undefined && okTo;
  const windowS = Number(health.data?.challenge_window_s ?? 3600);
  const last = list.data?.batches.at(-1)?.submitted_time;
  const idle = idleDays(last);
  const flip = () => {
    setDir((d) => (d === "deposit" ? "withdraw" : "deposit"));
    setShown(false);
    setTried(false);
  };
  const chain = { name: "QoreChain", sub: "diana testnet" };
  const rollup = { name: "sdiqt-1", sub: "SDIQT rollup" };
  const [from, to] = dir === "deposit" ? [chain, rollup] : [rollup, chain];
  const steps = shown && ready && uqor ? bridgeSteps(dir, uqor, recipient.trim()) : [];

  return (
    <section className="page-band bridge" aria-labelledby="bridge-title">
      <h1 className="page-title" id="bridge-title">
        Bridge
      </h1>
      <form
        className="bridge-card"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          setShown(ready);
        }}
      >
        <div className="bridge-side">
          <label htmlFor="bridge-amount">You send from {from.name}</label>
          <div className="bridge-row">
            <input
              id="bridge-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={amount}
              aria-invalid={tried && uqor === undefined}
              aria-describedby="bridge-help"
              onChange={(e) => {
                setAmount(e.target.value.replace(",", "."));
                setShown(false);
              }}
            />
            <Asset {...from} />
          </div>
        </div>
        <button type="button" className="bridge-flip" onClick={flip} aria-label="Switch direction">
          <ArrowDownUp size={16} />
        </button>
        <div className="bridge-side bridge-out">
          <span>You receive on {to.name}</span>
          <div className="bridge-row">
            <output htmlFor="bridge-amount">{uqor ? amount.trim() : "0"}</output>
            <Asset {...to} />
          </div>
        </div>
        {needsTo && (
          <label className="bridge-to">
            Recipient on QoreChain
            <input
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="qor1..."
              value={recipient}
              aria-invalid={tried && !okTo}
              onChange={(e) => {
                setRecipient(e.target.value);
                setShown(false);
              }}
            />
          </label>
        )}
        <output id="bridge-help" className="bridge-error">
          {tried && uqor === undefined
            ? "Enter an amount above 0 with at most 6 decimals."
            : tried && !okTo
              ? "Enter a full QoreChain address that starts with qor1."
              : ""}
        </output>
        {idle !== undefined && (
          <p className="bridge-note" role="note">
            sdiqt-1 is paused. It last posted a batch {idle} {idle === 1 ? "day" : "days"} ago, and
            a new {dir === "deposit" ? "deposit" : "withdrawal"} waits in the inbox until it posts
            again.
          </p>
        )}
        <button type="submit" className="btn btn-accent btn-lg">
          {dir === "deposit" ? "Get the deposit commands" : "Get the withdrawal commands"}
        </button>
        <dl className="bridge-facts">
          <div>
            <dt>Rate</dt>
            <dd>1 QOR = 1 QOR</dd>
          </div>
          <div>
            <dt>Arrives</dt>
            <dd>
              {dir === "deposit" ? "With the next batch" : `${duration(windowS)} after its batch`}
            </dd>
          </div>
          <div>
            <dt>Last batch</dt>
            <dd>{last ? ago(last) : list.error ? "Unavailable" : "Reading"}</dd>
          </div>
        </dl>
      </form>

      {steps.length > 0 && (
        <div className="bridge-steps" aria-live="polite">
          <h2 className="split-title split-title-sm">Run these from the repository</h2>
          <p>
            Clone <a href={REPO_URL}>the source</a>, run <code>pnpm install</code>, then go step by
            step. Drop <code>--send</code> to simulate first. Your keys stay in files on your
            machine.
          </p>
          <ol>
            {steps.map((s, i) => (
              <Step key={s.title} step={s} n={i + 1} />
            ))}
          </ol>
        </div>
      )}

      <div className="bridge-history">
        <h2 className="split-title split-title-sm">Paid withdrawals</h2>
        <ul>
          {PAID.map((p) => (
            <li key={p.tx}>
              <span className="bridge-paid">{p.amount}</span>
              <Link to={`/r/sdiqt-1?batch=${p.batch}`}>{p.how}</Link>
              <Hash value={p.tx} href={txUrl(p.tx)} />
            </li>
          ))}
        </ul>
        <p className="t-caption">{CHAIN_NOTE}</p>
      </div>
    </section>
  );
}

function Asset({ name, sub }: { name: string; sub: string }) {
  return (
    <span className="asset">
      <span className="asset-mark" aria-hidden="true">
        {name === "sdiqt-1" ? <LogoGlyph /> : "Q"}
      </span>
      <span>
        QOR
        <span className="t-caption">{sub}</span>
      </span>
    </span>
  );
}

function Step({ step, n }: { step: BridgeStep; n: number }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(step.cmd);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the command stays selectable.
    }
  };
  return (
    <li>
      <div className="bridge-step-head">
        <span className="mono-label">{String(n).padStart(2, "0")}</span>
        <h3>{step.title}</h3>
        <button
          type="button"
          className="text-link"
          onClick={copy}
          aria-label={`${copied ? "Copied" : "Copy"}: ${step.title}`}
        >
          {copied ? "Copied" : "Copy"}
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>
      <p>{step.body}</p>
      <pre className="cmd">{step.cmd}</pre>
    </li>
  );
}
