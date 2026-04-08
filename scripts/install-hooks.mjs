#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const gitDir = path.join(rootDir, ".git");

if (!fs.existsSync(gitDir) || process.env.SKIP_HOOKS === "1") {
  console.log("[hooks] skipping hook install");
  process.exit(0);
}

const result = spawnSync("pnpm", ["exec", "lefthook", "install"], {
  cwd: rootDir,
  stdio: "inherit",
  shell: process.platform === "win32",
});

process.exit(result.status ?? 0);
