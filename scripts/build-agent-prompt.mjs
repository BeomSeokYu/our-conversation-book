#!/usr/bin/env node

import {
  branchForTask,
  loadTaskContext,
  nextTask,
  resolveTask,
  roleForArea,
  workflowForTask,
} from "./task-helpers.mjs";

const args = process.argv.slice(2).filter((argument) => argument !== "--");
const mode = args[0];
const { tasks } = loadTaskContext();

let task;

if (!mode || mode === "next") {
  task = nextTask(tasks);
} else {
  task = resolveTask(tasks, mode);
}

if (!task) {
  console.error("No task could be resolved.");
  process.exit(1);
}

const legacyId = task.metadata?.originalId ?? String(task.id);
const roleFile = roleForArea(task.metadata?.area ?? "");
const workflowFile = workflowForTask(task);
const branch = branchForTask(task);

const prompt = [
  `AGENTS.md, docs/agent-workflow.md, ${roleFile}, ${workflowFile}를 먼저 읽고 작업해.`,
  `Task Master 작업 ${legacyId} (#${task.id}) 기준으로 진행해.`,
  `권장 브랜치는 ${branch}다.`,
  `구현 중에는 repo-native 스크립트를 우선 사용하고, 작업 범위를 넘는 변경은 하지 마.`,
  `작업 문서는 docs/tasks/${legacyId}.md에 남겨.`,
  "작업 후에는 필요한 검증을 판단해서 실행해.",
  "- 빠른 확인: pnpm verify:fast",
  "- 기본 게이트: pnpm verify",
  "- 빠른 런타임 확인: pnpm smoke",
  "- 런타임/Docker 영향: pnpm smoke:compose",
  "- UI 흐름 영향: pnpm test:playwright",
  `마지막으로 task 상태도 갱신해. 완료 전에는 pnpm task:verify -- ${legacyId}로 acceptance criteria를 확인하고, 시작이면 pnpm task:start -- ${legacyId}, 완료면 pnpm task:done -- ${legacyId}를 사용해.`,
  `현재 작업 요약: ${task.description}`,
].join("\n");

console.log(prompt);
