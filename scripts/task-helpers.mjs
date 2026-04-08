import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const taskMasterDir = path.join(rootDir, ".taskmaster");
export const tasksFile = path.join(taskMasterDir, "tasks", "tasks.json");
export const stateFile = path.join(taskMasterDir, "state.json");

export function currentTag() {
  if (!fs.existsSync(stateFile)) {
    return "master";
  }

  const state = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  return state.currentTag ?? "master";
}

export function loadTaskContext() {
  const store = JSON.parse(fs.readFileSync(tasksFile, "utf8"));
  const tag = currentTag();
  const bucket = store[tag];

  if (!bucket || !Array.isArray(bucket.tasks)) {
    throw new Error(`Task Master tag "${tag}" is missing a tasks array.`);
  }

  return {
    store,
    tag,
    tasks: bucket.tasks,
  };
}

export function resolveTask(tasks, id) {
  const normalized = id?.trim();

  return tasks.find((task) => {
    const originalId = task.metadata?.originalId;
    return String(task.id) === normalized || originalId === normalized;
  });
}

export function sortTasksByOriginalId(tasks) {
  return [...tasks].sort((left, right) => {
    const leftId = left.metadata?.originalId ?? String(left.id);
    const rightId = right.metadata?.originalId ?? String(right.id);

    return leftId.localeCompare(rightId, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

export function dependenciesDone(tasks, task) {
  return (task.dependencies ?? []).every((dependencyId) => {
    const dependency = resolveTask(tasks, String(dependencyId));
    return dependency?.status === "done";
  });
}

export function nextTask(tasks) {
  const orderedTasks = sortTasksByOriginalId(tasks);

  return (
    orderedTasks.find((task) => task.status === "in-progress") ??
    orderedTasks.find(
      (task) => task.status === "pending" && dependenciesDone(tasks, task),
    )
  );
}

export function roleForArea(area) {
  switch (area) {
    case "ops":
      return ".agents/roles/ops-worker.md";
    case "frontend":
      return ".agents/roles/frontend-worker.md";
    case "backend":
      return ".agents/roles/backend-worker.md";
    case "qa":
      return ".agents/roles/qa-worker.md";
    case "docs":
      return ".agents/roles/docs-worker.md";
    case "product":
      return ".agents/roles/ai-content-worker.md + .agents/roles/frontend-worker.md";
    default:
      return ".agents/roles/ai-content-worker.md";
  }
}

export function workflowForTask(task) {
  const originalId = task.metadata?.originalId ?? "";
  const area = task.metadata?.area ?? "";
  const title = task.title;
  const combined = `${originalId} ${area} ${title}`;

  if (combined.match(/fixture|demo|데모/i)) {
    return ".codex/workflows/fixtures-and-demo.md";
  }

  if (combined.match(/parser|episode|파싱/i)) {
    return ".codex/workflows/parser-and-episodes.md";
  }

  if (combined.match(/draft|편집|review/i)) {
    return ".codex/workflows/draft-editor.md";
  }

  if (combined.match(/auth|login|account|session|회원|권한|인증/i)) {
    return ".codex/workflows/fixtures-and-demo.md";
  }

  if (combined.match(/order|ordering|book print|books api|orders api|estimate|finalization/i)) {
    return ".codex/workflows/parser-and-episodes.md";
  }

  return ".codex/workflows/qa-and-release.md";
}

export function branchForTask(task) {
  return task.metadata?.branch ?? `codex/task-${task.id}`;
}

export function formatTask(task) {
  return [
    `${task.metadata?.originalId ?? task.id} (#${task.id}) [${task.status}]`,
    `${task.title}`,
    `priority=${task.priority} branch=${task.metadata?.branch ?? "-"}`,
    `dependsOn=${task.dependencies?.length ? task.dependencies.join(",") : "-"}`,
    `${task.description}`,
  ].join("\n");
}

export function sanitizeToken(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
