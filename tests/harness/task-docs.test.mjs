import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { loadTaskContext } from "../../scripts/task-helpers.mjs";
import {
  ensureTaskDocument,
  taskDocumentFailures,
  taskDocumentPath,
} from "../../scripts/task-docs.mjs";

const { tasks } = loadTaskContext();
const tm001 = tasks.find((task) => task.metadata?.originalId === "TM-001");
const app001 = tasks.find((task) => task.metadata?.originalId === "APP-001");

test("completed task docs pass completion validation", () => {
  assert.ok(tm001, "TM-001 must exist");
  assert.deepEqual(taskDocumentFailures(tm001, undefined, { requireCompleted: true }), []);
});

test("task doc helper creates a stub with incomplete markers for new tasks", () => {
  assert.ok(app001, "APP-001 must exist");

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ocb-task-docs-"));
  const absolutePath = ensureTaskDocument(app001, tempRoot);
  const contents = fs.readFileSync(absolutePath, "utf8");

  assert.equal(absolutePath, taskDocumentPath(app001, tempRoot));
  assert.match(contents, /^# APP-001 /m);
  assert.match(contents, /## Summary/);
  assert.match(contents, /## Acceptance/);
  assert.match(contents, /TODO:/);
  assert.match(contents, /- \[ \]/);

  const failures = taskDocumentFailures(app001, tempRoot, {
    requireCompleted: true,
  });

  assert.ok(failures.length > 0);
});
