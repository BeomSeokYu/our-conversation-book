import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { rootDir } from "../../scripts/task-helpers.mjs";

const bannedPatterns = [
  /또는 동등한/,
  /customer-facing/,
  /\bshell\b/i,
  /적절한/,
  /기준으로 동작/,
  /표시된다/,
  /보인다/,
];

function readTasks() {
  return JSON.parse(
    fs.readFileSync(
      path.join(rootDir, ".taskmaster", "tasks", "tasks.json"),
      "utf8",
    ),
  ).master.tasks;
}

function taskText(task) {
  return [
    task.title,
    task.description,
    task.details,
    task.testStrategy,
    ...(task.metadata?.acceptanceCriteria ?? []),
  ]
    .filter(Boolean)
    .join("\n");
}

test("task definitions avoid ambiguous wording in executable fields", () => {
  const tasks = readTasks();

  for (const task of tasks) {
    const text = taskText(task);

    for (const pattern of bannedPatterns) {
      assert.doesNotMatch(
        text,
        pattern,
        `${task.metadata?.originalId ?? task.id} contains ambiguous wording: ${pattern}`,
      );
    }
  }
});

test("task acceptance lists stay compact", () => {
  const tasks = readTasks();

  for (const task of tasks) {
    const count = task.metadata?.acceptanceCriteria?.length ?? 0;

    assert.ok(
      count >= 3 && count <= 4,
      `${task.metadata?.originalId ?? task.id} should keep 3-4 acceptance criteria, got ${count}`,
    );
  }
});
