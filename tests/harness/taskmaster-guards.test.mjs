import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { doneGuardFailures } from "../../scripts/taskmaster-guards.mjs";
import {
  needsSmokeVerification,
  recordVerificationState,
} from "../../scripts/verification-state.mjs";

function run(command, args, cwd, extraEnv = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      ...extraEnv,
    },
  });

  assert.equal(
    result.status,
    0,
    result.stderr?.trim() || result.stdout?.trim() || `${command} ${args.join(" ")} failed`,
  );

  return result.stdout.trim();
}

function createTempRepo() {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "ocb-guards-"));

  fs.mkdirSync(path.join(cwd, ".taskmaster", "tasks"), { recursive: true });
  fs.writeFileSync(
    path.join(cwd, ".taskmaster", "tasks", "tasks.json"),
    JSON.stringify(
      {
        master: {
          tasks: [
            {
              id: "1",
              status: "done",
              metadata: {
                originalId: "TM-001",
                branch: "codex/tm-001-agent-harness",
              },
            },
            {
              id: "2",
              status: "in-progress",
              dependencies: ["1"],
              metadata: {
                originalId: "APP-001",
                branch: "codex/app-001-ui-system",
              },
            },
          ],
        },
      },
      null,
      2,
    ) + "\n",
  );
  fs.writeFileSync(
    path.join(cwd, ".taskmaster", "state.json"),
    JSON.stringify({ currentTag: "master" }, null, 2) + "\n",
  );
  fs.writeFileSync(path.join(cwd, "README.md"), "# temp\n");
  fs.writeFileSync(path.join(cwd, "docker-compose.yml"), "services: {}\n");

  run("git", ["init"], cwd);
  run("git", ["checkout", "-b", "codex/app-001-ui-system"], cwd);
  run("git", ["add", "."], cwd);
  run(
    "git",
    [
      "-c",
      "user.name=Codex",
      "-c",
      "user.email=codex@example.com",
      "commit",
      "-m",
      "init",
    ],
    cwd,
  );

  return cwd;
}

const task = {
  id: "2",
  metadata: {
    originalId: "APP-001",
    branch: "codex/app-001-ui-system",
  },
};

const passingVerifier = {
  taskDocumentFailures: [],
  taskVerifierEntry: { status: "implemented", criteria: [] },
  taskVerifierResult: { ok: true, failures: [] },
};

test("done guards require a matching verify run", () => {
  const cwd = createTempRepo();
  fs.writeFileSync(path.join(cwd, "README.md"), "# changed\n");

  const failures = doneGuardFailures(task, cwd, passingVerifier);

  assert.ok(
    failures.some((failure) => failure.includes("Run `pnpm verify`")),
    failures.join("\n"),
  );
});

test("done guards accept a current verify record on the task branch", () => {
  const cwd = createTempRepo();
  fs.writeFileSync(path.join(cwd, "README.md"), "# changed\n");
  recordVerificationState("verify", cwd);

  const failures = doneGuardFailures(task, cwd, passingVerifier);

  assert.deepEqual(failures, []);
});

test("done guards require smoke for Docker-sensitive changes", () => {
  const cwd = createTempRepo();
  fs.writeFileSync(path.join(cwd, "docker-compose.yml"), "services:\n  web: {}\n");
  recordVerificationState("verify", cwd);

  const failures = doneGuardFailures(task, cwd, passingVerifier);

  assert.equal(needsSmokeVerification(["docker-compose.yml"]), true);
  assert.ok(
    failures.some((failure) => failure.includes("Run `pnpm smoke:compose`")),
    failures.join("\n"),
  );

  recordVerificationState("smoke-compose", cwd);
  assert.deepEqual(doneGuardFailures(task, cwd, passingVerifier), []);
});

test("done guards reject mismatched branches", () => {
  const cwd = createTempRepo();
  run("git", ["checkout", "-b", "codex/wrong-branch"], cwd);
  fs.writeFileSync(path.join(cwd, "README.md"), "# changed\n");
  recordVerificationState("verify", cwd);

  const failures = doneGuardFailures(task, cwd, passingVerifier);

  assert.ok(
    failures.some((failure) => failure.includes("must be completed from branch")),
    failures.join("\n"),
  );
});

test("done guards block tasks without an implemented task verifier", () => {
  const cwd = createTempRepo();
  fs.writeFileSync(path.join(cwd, "README.md"), "# changed\n");
  recordVerificationState("verify", cwd);

  const failures = doneGuardFailures(task, cwd);

  assert.ok(
    failures.some((failure) => failure.includes("Task verifier for APP-001")),
    failures.join("\n"),
  );
});

test("done guards block tasks without a completed task document", () => {
  const cwd = createTempRepo();
  fs.writeFileSync(path.join(cwd, "README.md"), "# changed\n");
  recordVerificationState("verify", cwd);

  const failures = doneGuardFailures(task, cwd, {
    taskVerifierEntry: { status: "implemented", criteria: [] },
    taskVerifierResult: { ok: true, failures: [] },
  });

  assert.ok(
    failures.some((failure) => failure.includes("Missing task document")),
    failures.join("\n"),
  );
});
