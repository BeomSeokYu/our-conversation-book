#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import {
  branchForTask,
  dependenciesDone,
  formatTask,
  loadTaskContext,
  nextTask,
  resolveTask,
  rootDir,
  sortTasksByOriginalId,
} from "./task-helpers.mjs";
import { ensureTaskDocument, taskDocumentRelativePath } from "./task-docs.mjs";
import { doneGuardFailures, unmetDependencies } from "./taskmaster-guards.mjs";

function requireTaskId(id) {
  if (!id) {
    console.error("Task id is required.");
    process.exit(1);
  }
}

function runTaskMaster(args) {
  const result = spawnSync("task-master", [...args, "-p", rootDir], {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const [command, rawTaskId] = process.argv.slice(2).filter((argument) => argument !== "--");
const taskId = rawTaskId?.trim();
const context = loadTaskContext();

switch (command) {
  case "list": {
    for (const task of sortTasksByOriginalId(context.tasks)) {
      const ready = task.status === "pending" && dependenciesDone(context.tasks, task);
      const marker = ready ? "*" : " ";
      const label = task.metadata?.originalId ?? task.id;
      const area = task.metadata?.area ?? "-";
      console.log(`${marker} ${label}\t${task.status}\t${area}\t${task.title}`);
    }
    break;
  }
  case "next": {
    const readyTask = nextTask(context.tasks);

    if (!readyTask) {
      console.log("No ready task found.");
      process.exit(0);
    }

    console.log(formatTask(readyTask));
    break;
  }
  case "show": {
    requireTaskId(taskId);
    const task = resolveTask(context.tasks, taskId);

    if (!task) {
      console.error(`Task not found: ${taskId}`);
      process.exit(1);
    }

    console.log(formatTask(task));
    console.log("");
    console.log("Acceptance criteria:");
    for (const criterion of task.metadata?.acceptanceCriteria ?? []) {
      console.log(`- ${criterion}`);
    }
    break;
  }
  case "start": {
    requireTaskId(taskId);
    const task = resolveTask(context.tasks, taskId);

    if (!task) {
      console.error(`Task not found: ${taskId}`);
      process.exit(1);
    }

    const blockedDependencies = unmetDependencies(context.tasks, task);

    if (blockedDependencies.length > 0) {
      console.error(
        `Cannot start ${task.metadata?.originalId ?? task.id}; dependencies are not done: ${blockedDependencies
          .map((dependency) => dependency?.metadata?.originalId ?? dependency?.id ?? "unknown")
          .join(", ")}`,
      );
      process.exit(1);
    }

    ensureTaskDocument(task);
    runTaskMaster(["set-status", String(task.id), "in-progress"]);
    console.log(`Started ${task.metadata?.originalId ?? task.id}`);
    console.log(`Task doc: ${taskDocumentRelativePath(task)}`);
    break;
  }
  case "done": {
    requireTaskId(taskId);
    const task = resolveTask(context.tasks, taskId);

    if (!task) {
      console.error(`Task not found: ${taskId}`);
      process.exit(1);
    }

    const failures = doneGuardFailures(task);

    if (failures.length > 0) {
      for (const failure of failures) {
        console.error(`[guard] ${failure}`);
      }
      process.exit(1);
    }

    runTaskMaster(["set-status", String(task.id), "done"]);
    console.log(`Completed ${task.metadata?.originalId ?? task.id}`);
    break;
  }
  case "branch": {
    requireTaskId(taskId);
    const task = resolveTask(context.tasks, taskId);

    if (!task) {
      console.error(`Task not found: ${taskId}`);
      process.exit(1);
    }

    console.log(branchForTask(task));
    break;
  }
  case "doc": {
    requireTaskId(taskId);
    const task = resolveTask(context.tasks, taskId);

    if (!task) {
      console.error(`Task not found: ${taskId}`);
      process.exit(1);
    }

    ensureTaskDocument(task);
    console.log(taskDocumentRelativePath(task));
    break;
  }
  default: {
    console.log("Usage: node scripts/taskmaster.mjs <list|next|show|start|done|doc|branch> [TASK_ID]");
  }
}
