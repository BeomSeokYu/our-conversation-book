import { spawnSync } from "node:child_process";
import { branchForTask, resolveTask, rootDir } from "./task-helpers.mjs";
import { taskDocumentFailures } from "./task-docs.mjs";
import {
  runTaskVerifier,
  taskVerifierDefinitionFailures,
} from "./task-verifiers.mjs";
import {
  collectWorktreeSnapshot,
  isVerificationCurrent,
  loadVerificationState,
  needsSmokeVerification,
} from "./verification-state.mjs";

function runGit(args, cwd = rootDir) {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
  });

  if (result.status !== 0) {
    const message = result.stderr?.trim() || result.stdout?.trim() || `git ${args.join(" ")} failed`;
    throw new Error(message);
  }

  return (result.stdout ?? "").trim();
}

export function unmetDependencies(tasks, task) {
  return (task.dependencies ?? [])
    .map((dependencyId) => resolveTask(tasks, String(dependencyId)))
    .filter((dependency) => !dependency || dependency.status !== "done");
}

export function currentBranchName(cwd = rootDir) {
  return runGit(["branch", "--show-current"], cwd);
}

export function doneGuardFailures(task, cwd = rootDir, options = {}) {
  const failures = [];
  const expectedBranch = branchForTask(task);
  const currentBranch = currentBranchName(cwd);
  const snapshot = collectWorktreeSnapshot(cwd);
  const verificationState = loadVerificationState(cwd);
  const documentFailures =
    options.taskDocumentFailures ??
    taskDocumentFailures(task, cwd, { requireCompleted: true });
  const verifierDefinitionFailures = options.taskVerifierEntry
    ? []
    : taskVerifierDefinitionFailures(task);

  if (expectedBranch && currentBranch !== expectedBranch) {
    failures.push(
      `Task ${task.metadata?.originalId ?? task.id} must be completed from branch ${expectedBranch} (current: ${currentBranch}).`,
    );
  }

  failures.push(...documentFailures);
  failures.push(...verifierDefinitionFailures);

  if (verifierDefinitionFailures.length === 0) {
    const taskVerifierResult =
      options.taskVerifierResult ?? runTaskVerifier(task);
    failures.push(...taskVerifierResult.failures);
  }

  if (!isVerificationCurrent(verificationState.verify, snapshot)) {
    failures.push("Run `pnpm verify` for the current branch and changes before marking the task done.");
  }

  if (
    needsSmokeVerification(snapshot.changedFiles) &&
    !isVerificationCurrent(verificationState["smoke-compose"], snapshot)
  ) {
    failures.push(
      "Runtime or Docker-sensitive changes were detected. Run `pnpm smoke:compose` for the current branch and changes before marking the task done.",
    );
  }

  return failures;
}
