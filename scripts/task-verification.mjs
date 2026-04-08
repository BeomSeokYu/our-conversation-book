#!/usr/bin/env node

import { loadTaskContext, resolveTask } from "./task-helpers.mjs";
import { taskDocumentFailures } from "./task-docs.mjs";
import { runTaskVerifier, taskIdentifier } from "./task-verifiers.mjs";

function printUsage() {
  console.log("Usage: node scripts/task-verification.mjs <TASK_ID>");
}

const [taskId] = process.argv.slice(2).filter((argument) => argument !== "--");

if (!taskId) {
  printUsage();
  process.exit(1);
}

const { tasks } = loadTaskContext();
const task = resolveTask(tasks, taskId);

if (!task) {
  console.error(`Task not found: ${taskId}`);
  process.exit(1);
}

const docFailures = taskDocumentFailures(task, undefined, {
  requireCompleted: true,
});
const result = runTaskVerifier(task);

if (docFailures.length > 0 || !result.ok) {
  console.error(`[task-verify] ${taskIdentifier(task)} failed`);
  for (const failure of docFailures) {
    console.error(`- ${failure}`);
  }
  for (const failure of result.failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`[task-verify] ${taskIdentifier(task)} passed`);
for (const entry of result.results) {
  console.log(`- ${entry.criterion}`);
}
