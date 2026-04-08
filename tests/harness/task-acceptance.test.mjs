import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { loadTaskContext, rootDir } from "../../scripts/task-helpers.mjs";
import {
  getTaskVerifier,
  missingTaskVerifierEntries,
  runTaskVerifier,
  taskIdentifier,
} from "../../scripts/task-verifiers.mjs";

const { tasks } = loadTaskContext();
const tm001 = tasks.find((task) => task.metadata?.originalId === "TM-001");

test("every task has an explicit task verifier registration", () => {
  assert.deepEqual(missingTaskVerifierEntries(), []);
});

test("completed tasks keep implemented task verifiers aligned", () => {
  for (const task of tasks.filter((entry) => entry.status === "done")) {
    const taskId = taskIdentifier(task);
    const verifier = getTaskVerifier(task);

    assert.ok(verifier, `Missing task verifier for ${taskId}`);
    assert.equal(verifier?.status, "implemented");
    assert.deepEqual(
      verifier?.criteria?.map((entry) => entry.criterion),
      task.metadata?.acceptanceCriteria,
    );
  }
});

test("TM-001 task verifier passes", () => {
  assert.ok(tm001, "TM-001 must exist in Task Master");
  const result = runTaskVerifier(tm001);

  assert.equal(result.ok, true, result.failures.join("\n"));
});

test("task verification CLI succeeds for TM-001", () => {
  const result = spawnSync(
    "node",
    [path.join(rootDir, "scripts", "task-verification.mjs"), "TM-001"],
    {
      cwd: rootDir,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /\[task-verify\] TM-001 passed/);
});

test("pending tasks with unimplemented verifiers stay blocked", () => {
  const pendingTasks = tasks.filter((task) => {
    if (task.status !== "pending") {
      return false;
    }

    const verifier = getTaskVerifier(task);
    return verifier?.status !== "implemented";
  });

  if (pendingTasks.length === 0) {
    assert.equal(pendingTasks.length, 0);
    return;
  }

  const result = runTaskVerifier(pendingTasks[0]);

  assert.equal(result.ok, false);
  assert.match(result.failures[0] ?? "", /task verifier/i);
});
