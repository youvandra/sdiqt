import { api, usePolled } from "../lib/api.ts";
import { num } from "../lib/format.ts";
import {
  API_SCHEMA_URL,
  CHAIN_ID,
  DOCS_URL,
  ISSUES_URL,
  LICENSE_URL,
  LIMITS_URL,
  PROOF_URL,
  RDK_DOCS_URL,
  REPO_URL,
  SPECS_URL,
  THREAT_MODEL_URL,
  VERIFIER_URL,
} from "../lib/links.ts";
import { GitHubMark } from "./Icons.tsx";
import { Logo } from "./Logo.tsx";
import { EXPLORER_ITEMS, SmartLink } from "./Nav.tsx";

const COLUMNS = [
  {
    title: "Pages",
    links: [
      { label: "Bridge", to: "/bridge" },
      { label: "Ecosystem", to: "/ecosystem" },
      { label: "Stats", to: "/stats" },
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
    ],
  },
  { title: "Explorer", links: EXPLORER_ITEMS },
  {
    title: "Tools",
    links: [
      { label: "Verify a proof", to: "/#verify" },
      { label: "Verifier CLI", to: VERIFIER_URL },
      { label: "Watchtower API", to: API_SCHEMA_URL },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Docs", to: DOCS_URL },
      { label: "Evidence", to: PROOF_URL },
      { label: "Specs", to: SPECS_URL },
      { label: "Threat model", to: THREAT_MODEL_URL },
      { label: "Limits", to: LIMITS_URL },
      { label: "QoreChain rollup docs", to: RDK_DOCS_URL },
      { label: "Report an issue", to: ISSUES_URL },
      { label: "License", to: LICENSE_URL },
    ],
  },
];

export function Footer() {
  const health = usePolled(api.health, "health", 30_000);
  const height = health.data?.last_poll_height;
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-about">
          <Logo />
          <p className="t-small">© 2026 SDIQT. Testnet software.</p>
          <p className="t-small">
            {CHAIN_ID} block{" "}
            <span className="footer-block">{height ? `#${num(height)}` : "Reading"}</span>
          </p>
          <a
            className="icon-btn footer-github"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="SDIQT source code on GitHub"
          >
            <GitHubMark />
          </a>
        </div>
        <div className="footer-nav">
          {COLUMNS.map((c) => (
            <div className="footer-col" key={c.title}>
              <span className="mono-label">{c.title}</span>
              {c.links.map((l) => (
                <SmartLink key={l.label} to={l.to} className="t-small">
                  {l.label}
                </SmartLink>
              ))}
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}
