#!/usr/bin/env node

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { rootDir } from "./task-helpers.mjs";

function isInternalVerificationArtifact(filePath) {
  return (
    filePath === ".taskmaster/tmp/verification-state.json" ||
    filePath.startsWith(".taskmaster/tmp/")
  );
}

function runGit(args, cwd = rootDir, allowedStatuses = [0]) {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
  });

  if (!allowedStatuses.includes(result.status ?? -1)) {
    const message = result.stderr?.trim() || result.stdout?.trim() || `git ${args.join(" ")} failed`;
    throw new Error(message);
  }

  return result.stdout ?? "";
}

function gitPathList(args, cwd = rootDir) {
  return runGit(args, cwd)
    .split("\0")
    .map((value) => value.trim())
    .filter(Boolean);
}

export function verificationStateFileFor(cwd = rootDir) {
  return path.join(cwd, ".taskmaster", "tmp", "verification-state.json");
}

export function collectWorktreeSnapshot(cwd = rootDir) {
  const branch = runGit(["branch", "--show-current"], cwd).trim();
  const head = runGit(["rev-parse", "HEAD"], cwd).trim();
  // `git diff` exits with 1 when differences are present, which is expected here.
  const trackedDiff = runGit(["diff", "--binary", "HEAD"], cwd, [0, 1]);
  const trackedFiles = gitPathList(["diff", "--name-only", "-z", "HEAD"], cwd).filter(
    (file) => !isInternalVerificationArtifact(file),
  );
  const untrackedFiles = gitPathList(
    ["ls-files", "--others", "--exclude-standard", "-z"],
    cwd,
  ).filter((file) => !isInternalVerificationArtifact(file));

  const hash = crypto.createHash("sha256");
  hash.update(trackedDiff);
  hash.update("\0");

  for (const file of [...untrackedFiles].sort()) {
    const absolutePath = path.join(cwd, file);
    hash.update(file);
    hash.update("\0");

    if (fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile()) {
      hash.update(fs.readFileSync(absolutePath));
    }

    hash.update("\0");
  }

  return {
    branch,
    head,
    fingerprint: hash.digest("hex"),
    changedFiles: [...new Set([...trackedFiles, ...untrackedFiles])].sort(),
  };
}

export function loadVerificationState(cwd = rootDir) {
  const stateFile = verificationStateFileFor(cwd);

  if (!fs.existsSync(stateFile)) {
    return {};
  }

  return JSON.parse(fs.readFileSync(stateFile, "utf8"));
}

export function recordVerificationState(kind, cwd = rootDir) {
  const snapshot = collectWorktreeSnapshot(cwd);
  const stateFile = verificationStateFileFor(cwd);
  const previousState = loadVerificationState(cwd);
  const nextState = {
    ...previousState,
    [kind]: {
      ...snapshot,
      recordedAt: new Date().toISOString(),
    },
  };

  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(nextState, null, 2) + "\n");

  return nextState[kind];
}

export function isVerificationCurrent(entry, snapshot) {
  return Boolean(
    entry &&
      entry.branch === snapshot.branch &&
      entry.head === snapshot.head &&
      entry.fingerprint === snapshot.fingerprint,
  );
}

const smokeSensitivePatterns = [
  /^docker-compose\.yml$/,
  /^\.env(?:\..+)?$/,
  /(?:^|\/)Dockerfile$/,
  /^scripts\/smoke\.sh$/,
  /^scripts\/smoke-compose\.sh$/,
  /^scripts\/run-smoke-gate\.sh$/,
];

export function needsSmokeVerification(changedFiles) {
  return changedFiles.some((file) =>
    smokeSensitivePatterns.some((pattern) => pattern.test(file)),
  );
}

function printUsage() {
  console.log("Usage: node scripts/verification-state.mjs record <fast|verify|smoke|smoke-compose|playwright>");
}

function main() {
  const [command, kind] = process.argv.slice(2);

  if (command !== "record" || !kind) {
    printUsage();
    process.exit(command ? 1 : 0);
  }

  recordVerificationState(kind);
  console.log(`[verification] recorded ${kind}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
