import {
  ArrowLeftRight,
  ArrowUpRight,
  Blocks,
  ChevronDown,
  LayoutGrid,
  Menu as MenuIcon,
  Search,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { trapTab } from "../lib/dom.ts";
import { DOCS_URL, PROOF_URL, REPO_URL, SPECS_URL } from "../lib/links.ts";
import { GitHubMark } from "./Icons.tsx";
import { Logo } from "./Logo.tsx";
import { SearchPalette } from "./SearchPalette.tsx";

interface Item {
  label: string;
  to: string;
  hint?: string;
}

/** Menu contents, shared by the top bar, the phone sheet and the footer. */
export const EXPLORER_ITEMS: Item[] = [
  { label: "Overview", to: "/rollups", hint: "Newest batches on every rollup" },
  { label: "All rollups", to: "/rollups#rollups", hint: "Coverage, matches and wrong roots" },
  { label: "sdiqt-1", to: "/r/sdiqt-1", hint: "The rollup with a STARK per batch" },
];
export const PROOF_ITEMS: Item[] = [
  { label: "Verify a proof", to: "/#verify", hint: "In your browser or with the CLI" },
  { label: "How it works", to: "/#how-it-works", hint: "From a signed entry to a proof" },
  { label: "Evidence", to: PROOF_URL, hint: "Every claim with its transaction" },
  { label: "Specs", to: SPECS_URL, hint: "Bundle, receipt, QSTR and exit formats" },
];

const external = (to: string) => to.startsWith("http");

export function SmartLink({
  to,
  children,
  className,
  onClick,
}: {
  to: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return external(to) ? (
    <a className={className} href={to} target="_blank" rel="noreferrer" onClick={onClick}>
      {children}
    </a>
  ) : (
    <Link className={className} to={to} onClick={onClick}>
      {children}
    </Link>
  );
}

function Dropdown({ label, items, active }: { label: string; items: Item[]; active: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only watches focus leaving the menu
    <div
      className="nav-drop"
      ref={root}
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={button}
        className="nav-link"
        data-active={active}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="nav-menu">
          {items.map((it) => (
            <SmartLink
              key={it.label}
              to={it.to}
              className="nav-menu-item"
              onClick={() => setOpen(false)}
            >
              <span className="t-small-strong">
                {it.label}
                {external(it.to) && <ArrowUpRight size={12} aria-hidden="true" />}
              </span>
              <span className="t-caption">{it.hint}</span>
            </SmartLink>
          ))}
        </div>
      )}
    </div>
  );
}

/** Top bar: logo, routes, search and the main action. Phones get a bottom bar and a sheet. */
export function Nav() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [search, setSearch] = useState(false);
  const [sheet, setSheet] = useState(false);
  const closeSearch = useCallback(() => setSearch(false), []);
  const closeSheet = useCallback(() => setSheet(false), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSheet(false);
        setSearch((s) => !s);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const inExplorer = pathname === "/rollups" || pathname.startsWith("/r/");
  const route = (to: string, label: string) => (
    <Link
      to={to}
      className="nav-link"
      data-active={pathname === to}
      aria-current={pathname === to ? "page" : undefined}
    >
      {label}
    </Link>
  );

  return (
    <>
      <header className="nav" data-scrolled={scrolled || pathname !== "/"}>
        <div className="nav-inner">
          <Logo />
          <nav className="nav-links" aria-label="Main">
            {route("/bridge", "Bridge")}
            <Dropdown label="Explorer" items={EXPLORER_ITEMS} active={inExplorer} />
            {route("/ecosystem", "Ecosystem")}
            <Dropdown label="Proofs" items={PROOF_ITEMS} active={false} />
            {route("/stats", "Stats")}
            <a className="nav-link" href={DOCS_URL} target="_blank" rel="noreferrer">
              Docs
            </a>
          </nav>
          <div className="nav-end">
            <button
              type="button"
              className="nav-search"
              onClick={() => setSearch(true)}
              aria-label="Search"
            >
              <Search size={16} aria-hidden="true" />
              <span className="nav-search-text">Search</span>
              <kbd>⌘K</kbd>
            </button>
            <a
              className="icon-btn nav-github"
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="SDIQT on GitHub"
            >
              <GitHubMark />
            </a>
            <Link to="/#start" className="btn btn-accent nav-start">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <nav className="tabbar" aria-label="Sections">
        <Link to="/bridge" aria-current={pathname === "/bridge" ? "page" : undefined}>
          <ArrowLeftRight size={20} aria-hidden="true" />
          Bridge
        </Link>
        <Link to="/rollups" aria-current={inExplorer ? "page" : undefined}>
          <Blocks size={20} aria-hidden="true" />
          Explorer
        </Link>
        <Link to="/ecosystem" aria-current={pathname === "/ecosystem" ? "page" : undefined}>
          <LayoutGrid size={20} aria-hidden="true" />
          Ecosystem
        </Link>
        <button type="button" aria-expanded={sheet} onClick={() => setSheet(true)}>
          <MenuIcon size={20} aria-hidden="true" />
          More
        </button>
      </nav>

      {sheet && <Sheet onClose={closeSheet} />}
      {search && <SearchPalette onClose={closeSearch} />}
    </>
  );
}

/** The phone menu behind "More": everything the top bar holds on a wide screen. */
function Sheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (ref.current) trapTab(ref.current, e);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      before?.focus();
    };
  }, [onClose]);

  const pages: Item[] = [
    { label: "Stats", to: "/stats" },
    { label: "Docs", to: DOCS_URL },
    { label: "GitHub", to: REPO_URL },
  ];
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Menu" ref={ref}>
      <div className="sheet-head">
        <Logo />
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close menu">
          <X size={20} />
        </button>
      </div>
      {[
        { title: "Explorer", items: EXPLORER_ITEMS },
        { title: "Proofs", items: PROOF_ITEMS },
        { title: "Pages", items: pages },
      ].map((g) => (
        <div className="sheet-group" key={g.title}>
          <span className="mono-label">{g.title}</span>
          {g.items.map((it) => (
            <SmartLink key={it.label} to={it.to} className="sheet-link" onClick={onClose}>
              {it.label}
              {external(it.to) && <ArrowUpRight size={14} aria-hidden="true" />}
            </SmartLink>
          ))}
        </div>
      ))}
    </div>
  );
}
