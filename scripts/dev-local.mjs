#!/usr/bin/env node

// One command for local development: the watchtower dev fixture (served on
// 127.0.0.1:8802) and the explorer, with the explorer's /api proxy pointed at
// the fixture. Ctrl-C stops both. Use `pnpm dev:live` instead to read the live
// sdiqt.xyz API without the fixture.
//
//   pnpm dev:local

import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOWER = "127.0.0.1:8802";

const fixture = spawn("node", ["apps/watchtower/scripts/dev-fixture.ts", "--listen", TOWER], {
  cwd: root,
  stdio: "inherit",
});

const explorer = spawn("pnpm", ["--dir", "apps/explorer", "dev"], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, SDIQT_TOWER_URL: `http://${TOWER}` },
});

const children = [fixture, explorer];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill("SIGTERM");
  }
  process.exit(code);
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
for (const child of children) {
  child.on("exit", (code) => {
    if (!stopping) stop(code ?? 0);
  });
}
