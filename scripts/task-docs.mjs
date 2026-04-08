import fs from "node:fs";
import path from "node:path";
import { rootDir } from "./task-helpers.mjs";

export function taskIdentifier(task) {
  return task.metadata?.originalId ?? String(task.id);
}

export function taskDocumentRelativePath(task) {
  return path.posix.join("docs", "tasks", `${taskIdentifier(task)}.md`);
}

export function taskDocumentPath(task, cwd = rootDir) {
  return path.join(cwd, taskDocumentRelativePath(task));
}

export function taskDocumentTemplate(task) {
  const taskId = taskIdentifier(task);
  const branch = task.metadata?.branch ?? `codex/task-${task.id}`;
  const acceptanceCriteria = task.metadata?.acceptanceCriteria ?? [];
  const acceptanceBlock =
    acceptanceCriteria.length > 0
      ? acceptanceCriteria.map((criterion) => `- [ ] ${criterion}`).join("\n")
      : "- [ ] TODO: Add acceptance criteria.";

  return `# ${taskId} ${task.title}

## Summary
- Status: TODO
- Branch: ${branch}
- Last updated: TODO

## Acceptance
${acceptanceBlock}

## Decisions
- TODO: Record key implementation decisions and rationale.

## Verification
- TODO: Record commands run and the key result.

## Handoff
- TODO: Record residual risks, follow-ups, or \`None\`.
`;
}

export function ensureTaskDocument(task, cwd = rootDir) {
  const absolutePath = taskDocumentPath(task, cwd);

  if (!fs.existsSync(absolutePath)) {
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, taskDocumentTemplate(task));
  }

  return absolutePath;
}

export function taskDocumentFailures(task, cwd = rootDir, options = {}) {
  const requireCompleted = options.requireCompleted ?? false;
  const absolutePath = taskDocumentPath(task, cwd);
  const relativePath = taskDocumentRelativePath(task);

  if (!fs.existsSync(absolutePath)) {
    return [`Missing task document: ${relativePath}`];
  }

  const contents = fs.readFileSync(absolutePath, "utf8");
  const failures = [];
  const requiredMarkers = [
    `# ${taskIdentifier(task)} `,
    "## Summary",
    "## Acceptance",
    "## Decisions",
    "## Verification",
    "## Handoff",
  ];

  for (const marker of requiredMarkers) {
    if (!contents.includes(marker)) {
      failures.push(`Task document ${relativePath} is missing required section: ${marker}`);
    }
  }

  if (requireCompleted) {
    if (contents.includes("TODO:")) {
      failures.push(`Task document ${relativePath} still contains TODO markers.`);
    }

    if (/^- \[ \] /m.test(contents)) {
      failures.push(`Task document ${relativePath} still has unchecked acceptance items.`);
    }
  }

  return failures;
}
