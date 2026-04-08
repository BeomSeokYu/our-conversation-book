import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { loadTaskContext, rootDir } from "./task-helpers.mjs";
import {
  collectWorktreeSnapshot,
  isVerificationCurrent,
  loadVerificationState,
} from "./verification-state.mjs";

function readFromRoot(relativePath) {
  return fs.readFileSync(path.join(rootDir, relativePath), "utf8");
}

function writeExecutable(filePath, contents) {
  fs.writeFileSync(filePath, contents);
  fs.chmodSync(filePath, 0o755);
}

function runTm001TaskStatusCheck() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ocb-taskmaster-"));
  const scriptsDir = path.join(tempRoot, "scripts");
  const tasksDir = path.join(tempRoot, ".taskmaster", "tasks");
  const binDir = path.join(tempRoot, "bin");

  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.mkdirSync(tasksDir, { recursive: true });
  fs.mkdirSync(binDir, { recursive: true });

  for (const scriptName of [
    "task-docs.mjs",
    "taskmaster.mjs",
    "task-helpers.mjs",
    "taskmaster-guards.mjs",
    "task-verifiers.mjs",
    "verification-state.mjs",
  ]) {
    fs.copyFileSync(
      path.join(rootDir, "scripts", scriptName),
      path.join(scriptsDir, scriptName),
    );
  }

  fs.copyFileSync(
    path.join(rootDir, ".taskmaster", "tasks", "tasks.json"),
    path.join(tasksDir, "tasks.json"),
  );
  fs.copyFileSync(
    path.join(rootDir, ".taskmaster", "state.json"),
    path.join(tempRoot, ".taskmaster", "state.json"),
  );

  writeExecutable(
    path.join(binDir, "task-master"),
    `#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const args = process.argv.slice(2);
if (args[0] !== "set-status") process.exit(1);
const taskId = args[1];
const status = args[2];
const projectIndex = args.indexOf("-p");
const projectRoot = projectIndex >= 0 ? args[projectIndex + 1] : process.cwd();
const taskFile = path.join(projectRoot, ".taskmaster", "tasks", "tasks.json");
const store = JSON.parse(fs.readFileSync(taskFile, "utf8"));
const bucket = store.master;
const task = bucket.tasks.find((entry) => String(entry.id) === String(taskId));
if (!task) process.exit(1);
task.status = status;
fs.writeFileSync(taskFile, JSON.stringify(store, null, 2) + "\\n");
`,
  );

  const result = spawnSync(
    "node",
    [path.join(scriptsDir, "taskmaster.mjs"), "start", "APP-001"],
    {
      cwd: tempRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${binDir}:${process.env.PATH ?? ""}`,
      },
    },
  );

  assert.equal(result.status, 0, result.stderr || result.stdout);

  const updatedStore = JSON.parse(
    fs.readFileSync(path.join(tasksDir, "tasks.json"), "utf8"),
  );
  const updatedTask = updatedStore.master.tasks.find(
    (task) => task.metadata?.originalId === "APP-001",
  );

  assert.equal(updatedTask?.status, "in-progress");
}

function placeholderTaskVerifier(note) {
  return {
    status: "pending",
    note,
  };
}

function assertCurrentVerification(kind, command) {
  const snapshot = collectWorktreeSnapshot(rootDir);
  const verificationState = loadVerificationState(rootDir);

  assert.ok(
    isVerificationCurrent(verificationState[kind], snapshot),
    `Run \`${command}\` for the current branch and changes before marking the task done.`,
  );
}

export const taskVerifierCatalog = {
  "TM-001": {
    status: "implemented",
    criteria: [
      {
        criterion: "에이전트 워크플로우가 레포 안에 문서화되어 있다.",
        verify() {
          assert.ok(fs.existsSync(path.join(rootDir, "AGENTS.md")));
          assert.ok(
            fs.existsSync(path.join(rootDir, "docs", "agent-workflow.md")),
          );
          assert.match(readFromRoot("AGENTS.md"), /## 시작 순서/);
          assert.match(
            readFromRoot("docs/agent-workflow.md"),
            /## 일일 작업 흐름/,
          );
        },
      },
      {
        criterion: "hook과 CI가 repo-native 검증 명령을 호출한다.",
        verify() {
          const lefthook = readFromRoot("lefthook.yml");
          const ci = readFromRoot(".github/workflows/ci.yml");

          assert.match(lefthook, /pnpm verify:fast/);
          assert.match(lefthook, /pnpm verify/);
          assert.match(lefthook, /pnpm smoke:prepush/);
          assert.match(ci, /run: pnpm verify/);
          assert.match(ci, /run: pnpm smoke:compose/);
          assert.match(ci, /run: pnpm test:playwright/);
        },
      },
      {
        criterion: "외부 서비스 없이도 task 상태를 갱신할 수 있다.",
        verify() {
          runTm001TaskStatusCheck();
        },
      },
    ],
  },
  "APP-001": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "packages/ui가 ref/stitch_design 기준 token, typography, spacing, surface 원칙을 공용 디자인 시스템 기준으로 export 한다.",
        verify() {
          const rootPackage = readFromRoot("package.json");
          const webPackage = readFromRoot("apps/web/package.json");
          const packageIndex = readFromRoot("packages/ui/src/index.ts");
          const tokens = readFromRoot("packages/ui/src/tokens.ts");

          assert.ok(
            fs.existsSync(path.join(rootDir, "packages", "ui", "package.json")),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "packages", "ui", "components.json"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "packages", "ui", "src", "tokens.css"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "packages", "ui", "src", "tokens.ts"),
            ),
          );
          assert.match(
            rootPackage,
            /--filter @our-conversation-book\/ui build/,
          );
          assert.match(rootPackage, /--filter @our-conversation-book\/ui lint/);
          assert.match(
            webPackage,
            /"@our-conversation-book\/ui": "workspace:\*"/,
          );
          assert.match(tokens, /primary: "#0058bc"/);
          assert.match(tokens, /primaryContainer: "#0070eb"/);
          assert.match(tokens, /fontFamilyDisplay:/);
          assert.match(tokens, /storyFrame/);
          assert.match(packageIndex, /uiBrand/);
          assert.match(packageIndex, /uiTokens/);
        },
      },
      {
        criterion:
          "Button, Input, Textarea, Card, Tabs, Table, Dialog, Sheet 등 최소 단위 primitive가 variant, size, state, composition props를 가지고 blocks가 이를 조립할 수 있다.",
        verify() {
          const packageIndex = readFromRoot("packages/ui/src/index.ts");
          const button = readFromRoot(
            "packages/ui/src/components/ui/button.tsx",
          );
          const checkbox = readFromRoot(
            "packages/ui/src/components/ui/checkbox.tsx",
          );
          const progressSteps = readFromRoot(
            "packages/ui/src/components/ui/progress-steps.tsx",
          );
          const blocks = readFromRoot(
            "packages/ui/src/components/blocks/index.tsx",
          );

          for (const primitivePath of [
            "packages/ui/src/components/ui/button.tsx",
            "packages/ui/src/components/ui/input.tsx",
            "packages/ui/src/components/ui/textarea.tsx",
            "packages/ui/src/components/ui/card.tsx",
            "packages/ui/src/components/ui/tabs.tsx",
            "packages/ui/src/components/ui/table.tsx",
            "packages/ui/src/components/ui/dialog.tsx",
            "packages/ui/src/components/ui/sheet.tsx",
          ]) {
            assert.ok(fs.existsSync(path.join(rootDir, primitivePath)));
          }

          assert.match(button, /variants:/);
          assert.match(button, /size:/);
          assert.match(button, /asChild/);
          assert.match(checkbox, /indeterminate/);
          assert.match(progressSteps, /currentStep/);
          assert.match(progressSteps, /steps: ProgressStep\[]/);
          assert.match(packageIndex, /export \{ Button, buttonVariants \}/);
          assert.match(packageIndex, /export \{ Input \}/);
          assert.match(packageIndex, /export \{ Textarea \}/);
          assert.match(packageIndex, /export \{\s*Card,/);
          assert.match(packageIndex, /export \{\s*Tabs,/);
          assert.match(packageIndex, /export \{\s*Table,/);
          assert.match(packageIndex, /export \{\s*Dialog,/);
          assert.match(packageIndex, /export \{\s*Sheet,/);
          assert.match(blocks, /import \{ Button \}/);
          assert.match(blocks, /import \{ Input \}/);
          assert.match(blocks, /import \{ Textarea \}/);
          assert.match(blocks, /import \{\s*Table,/);
        },
      },
      {
        criterion:
          "Storybook이 Primitives/* 와 Blocks/* 로 구성되고, primitive story가 controls를 통해 props, variants, states, composition contract를 실제로 검토할 수 있다.",
        verify() {
          const preview = readFromRoot("apps/web/.storybook/preview.ts");
          const primitiveStories = [
            "apps/web/src/stories/button.stories.tsx",
            "apps/web/src/stories/badge.stories.tsx",
            "apps/web/src/stories/input.stories.tsx",
            "apps/web/src/stories/textarea.stories.tsx",
            "apps/web/src/stories/checkbox.stories.tsx",
            "apps/web/src/stories/card.stories.tsx",
            "apps/web/src/stories/tabs.stories.tsx",
            "apps/web/src/stories/table.stories.tsx",
            "apps/web/src/stories/dialog.stories.tsx",
            "apps/web/src/stories/sheet.stories.tsx",
            "apps/web/src/stories/separator.stories.tsx",
            "apps/web/src/stories/progress-steps.stories.tsx",
          ];
          const blockStories = [
            "apps/web/src/stories/top-nav-bar.stories.tsx",
            "apps/web/src/stories/hero-section.stories.tsx",
            "apps/web/src/stories/demo-selector.stories.tsx",
            "apps/web/src/stories/upload-block.stories.tsx",
            "apps/web/src/stories/generation-status.stories.tsx",
            "apps/web/src/stories/account-history-card.stories.tsx",
            "apps/web/src/stories/draft-card.stories.tsx",
            "apps/web/src/stories/draft-page-editor.stories.tsx",
            "apps/web/src/stories/member-login-form.stories.tsx",
            "apps/web/src/stories/order-lookup-form.stories.tsx",
            "apps/web/src/stories/order-summary-panel.stories.tsx",
          ];

          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps", "web", ".storybook", "main.ts"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps", "web", ".storybook", "preview.ts"),
            ),
          );
          assert.match(preview, /storySort/);
          assert.match(preview, /Primitives/);
          assert.match(preview, /Blocks/);

          for (const storyPath of primitiveStories) {
            const source = readFromRoot(storyPath);
            assert.match(source, /title: "Primitives\//);
            assert.match(source, /args:/);
          }

          assert.match(
            readFromRoot("apps/web/src/stories/button.stories.tsx"),
            /argTypes:/,
          );
          assert.match(
            readFromRoot("apps/web/src/stories/input.stories.tsx"),
            /component: Input/,
          );
          assert.match(
            readFromRoot("apps/web/src/stories/tabs.stories.tsx"),
            /component: Tabs/,
          );

          for (const storyPath of blockStories) {
            const source = readFromRoot(storyPath);
            assert.match(source, /title: "Blocks\//);
            assert.match(source, /from "@our-conversation-book\/ui"/);
          }
        },
      },
      {
        criterion:
          "web 공개/계정 route가 packages/ui block 조립만 사용하고 route-local styling fork를 만들지 않는다.",
        verify() {
          const routePaths = [
            "apps/web/src/app/page.tsx",
            "apps/web/src/app/upload/page.tsx",
            "apps/web/src/app/drafts/[draftId]/page.tsx",
            "apps/web/src/app/order/preflight/page.tsx",
            "apps/web/src/app/orders/lookup/page.tsx",
            "apps/web/src/app/account/login/page.tsx",
            "apps/web/src/app/account/books/page.tsx",
            "apps/web/src/app/account/orders/page.tsx",
          ];

          for (const routePath of routePaths) {
            const source = readFromRoot(routePath);
            assert.match(source, /from "@our-conversation-book\/ui"/);
            assert.doesNotMatch(source, /RouteShell/);
            assert.doesNotMatch(source, /page\.module\.css/);
          }
        },
      },
    ],
  },
  "APP-002": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "레포에 synthetic Kakao chat txt, photo fixture, mock summary JSON, mock page plan JSON이 있다.",
        verify() {
          const fixtureIndex = JSON.parse(readFromRoot("fixtures/index.json"));

          assert.equal(fixtureIndex.version, 1);
          assert.deepEqual(
            fixtureIndex.fixtures.map((fixture) => fixture.id),
            ["txt-only", "txt-photo"],
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "fixtures/kakao/txt-only/chat.txt"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "fixtures/kakao/txt-photo/chat.txt"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "fixtures/ai/txt-only/summary.json"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "fixtures/ai/txt-photo/page-plan.json"),
            ),
          );
        },
      },
      {
        criterion:
          "`AiSummarizer` 인터페이스와 `MockAiSummarizer`, `LiveAiSummarizer` 계약이 정의된다.",
        verify() {
          const types = readFromRoot(
            "apps/api/src/ai-summarizer/ai-summarizer.types.ts",
          );
          const mock = readFromRoot(
            "apps/api/src/ai-summarizer/mock-ai-summarizer.service.ts",
          );
          const live = readFromRoot(
            "apps/api/src/ai-summarizer/live-ai-summarizer.service.ts",
          );

          assert.match(types, /export interface AiSummarizer/);
          assert.match(mock, /class MockAiSummarizer/);
          assert.match(live, /class LiveAiSummarizer/);
        },
      },
      {
        criterion:
          "web과 API가 같은 fixture ID를 기준으로 txt-only 및 txt-plus-photo demo 진입점을 노출한다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );
          const controller = readFromRoot("apps/api/src/app.controller.ts");

          assert.match(homePage, /getDemoFixture\("txt-only"\)/);
          assert.match(homePage, /getDemoFixture\("txt-photo"\)/);
          assert.match(demoPage, /getDemoFixture\(demoId\)/);
          assert.match(controller, /@Get\('demo\/:fixtureId'\)/);
        },
      },
      {
        criterion:
          "live key 없이도 effective AI mode와 effective Book Print mode가 UI와 API에서 드러난다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );
          const demoFixtures = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );
          const runtime = readFromRoot(
            "apps/api/src/ai-summarizer/ai-summarizer-runtime.service.ts",
          );

          assert.match(homePage, /AI effective/);
          assert.match(homePage, /BookPrint effective/);
          assert.match(demoPage, /AI effective/);
          assert.match(demoPage, /BookPrint effective/);
          assert.match(demoFixtures, /OPENAI_API_KEY \? 'live' : 'mock'/);
          assert.match(demoFixtures, /BOOKPRINT_API_KEY \? 'live' : 'demo'/);
          assert.match(runtime, /OPENAI_API_KEY \? 'live' : 'mock'/);
        },
      },
    ],
  },
  "APP-002A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "synthetic Kakao chat txt fixture가 txt-only, txt-plus-photo 두 경로 모두 준비된다.",
        verify() {
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "fixtures", "kakao", "txt-only", "chat.txt"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "fixtures", "kakao", "txt-photo", "chat.txt"),
            ),
          );
        },
      },
      {
        criterion:
          "photo fixture, mock summary JSON, mock page plan JSON이 같은 fixture ID 아래 정리된다.",
        verify() {
          const fixtureIndex = JSON.parse(readFromRoot("fixtures/index.json"));
          const txtOnly = fixtureIndex.fixtures.find(
            (fixture) => fixture.id === "txt-only",
          );
          const txtPhoto = fixtureIndex.fixtures.find(
            (fixture) => fixture.id === "txt-photo",
          );

          assert.ok(txtOnly);
          assert.ok(txtPhoto);
          assert.equal(Array.isArray(txtOnly.photos), true);
          assert.equal(txtOnly.photos.length, 0);
          assert.equal(Array.isArray(txtPhoto.photos), true);
          assert.ok(txtPhoto.photos.length >= 1);

          for (const relativePath of [
            txtOnly.mockSummary,
            txtOnly.mockPagePlan,
            txtPhoto.mockSummary,
            txtPhoto.mockPagePlan,
            ...txtPhoto.photos,
          ]) {
            assert.ok(fs.existsSync(path.join(rootDir, relativePath)));
          }
        },
      },
      {
        criterion:
          "fixture index/metadata가 결정적(deterministic)이고 실제 개인 데이터에 의존하지 않는다.",
        verify() {
          const fixtureIndex = JSON.parse(readFromRoot("fixtures/index.json"));

          assert.equal(fixtureIndex.version, 1);
          assert.deepEqual(
            fixtureIndex.fixtures.map((fixture) => fixture.id),
            ["txt-only", "txt-photo"],
          );

          const txtOnlyChat = readFromRoot("fixtures/kakao/txt-only/chat.txt");
          const txtPhotoChat = readFromRoot(
            "fixtures/kakao/txt-photo/chat.txt",
          );

          assert.doesNotMatch(
            txtOnlyChat,
            /(010-\d{4}-\d{4}|@|실명 주민등록번호)/,
          );
          assert.doesNotMatch(
            txtPhotoChat,
            /(010-\d{4}-\d{4}|@|실명 주민등록번호)/,
          );
        },
      },
    ],
  },
  "APP-002B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "API가 fixture ID 기준 demo metadata와 effective AI/Book Print mode를 응답으로 노출한다.",
        verify() {
          const controller = readFromRoot("apps/api/src/app.controller.ts");
          const service = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );
          const e2e = readFromRoot("apps/api/test/app.e2e-spec.ts");

          assert.ok(
            fs.existsSync(
              path.join(
                rootDir,
                "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
              ),
            ),
          );
          assert.match(controller, /@Get\('demo\/:fixtureId'\)/);
          assert.match(service, /getFixtureById/);
          assert.match(service, /modes:/);
          assert.match(e2e, /\/api\/demo\/:fixtureId/);
        },
      },
      {
        criterion:
          "fixture metadata shape 가 web 과 API 사이의 shared contract 로 고정된다.",
        verify() {
          const fixtureIndex = JSON.parse(readFromRoot("fixtures/index.json"));
          const service = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );

          assert.equal(fixtureIndex.version, 1);
          assert.match(service, /type DemoFixtureRecord/);
          assert.match(service, /mockSummary/);
          assert.match(service, /mockPagePlan/);
          assert.match(service, /photos: string\[]/);
        },
      },
      {
        criterion:
          "live key가 없을 때 mock/demo 경로로 결정적으로 fallback 된다.",
        verify() {
          const service = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );
          const e2e = readFromRoot("apps/api/test/app.e2e-spec.ts");

          assert.match(service, /OPENAI_API_KEY \? 'live' : 'mock'/);
          assert.match(service, /BOOKPRINT_API_KEY \? 'live' : 'demo'/);
          assert.match(e2e, /process\.env\.OPENAI_API_KEY \? 'live' : 'mock'/);
          assert.match(
            e2e,
            /process\.env\.BOOKPRINT_API_KEY \? 'live' : 'demo'/,
          );
        },
      },
    ],
  },
  "APP-002C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`AiSummarizer` 인터페이스와 `MockAiSummarizer`, `LiveAiSummarizer` 구현이 정의된다.",
        verify() {
          const runtime = readFromRoot(
            "apps/api/src/ai-summarizer/ai-summarizer-runtime.service.ts",
          );
          const types = readFromRoot(
            "apps/api/src/ai-summarizer/ai-summarizer.types.ts",
          );

          for (const filePath of [
            "apps/api/src/ai-summarizer/ai-summarizer.types.ts",
            "apps/api/src/ai-summarizer/mock-ai-summarizer.service.ts",
            "apps/api/src/ai-summarizer/live-ai-summarizer.service.ts",
            "apps/api/src/ai-summarizer/ai-summarizer-runtime.service.ts",
          ]) {
            assert.ok(fs.existsSync(path.join(rootDir, filePath)));
          }

          assert.match(types, /export interface AiSummarizer/);
          assert.match(runtime, /MockAiSummarizer/);
          assert.match(runtime, /LiveAiSummarizer/);
        },
      },
      {
        criterion:
          "mock implementation 이 fixture ID 기준으로 결정적인 결과를 반환한다.",
        verify() {
          const mockService = readFromRoot(
            "apps/api/src/ai-summarizer/mock-ai-summarizer.service.ts",
          );
          const e2e = readFromRoot("apps/api/test/app.e2e-spec.ts");

          assert.match(mockService, /summarizeFixture/);
          assert.match(mockService, /fixture\.mockSummary/);
          assert.match(mockService, /fixture\.mockPagePlan/);
          assert.match(e2e, /\/api\/demo\/:fixtureId\/artifacts/);
          assert.match(e2e, /summaryVersion/);
          assert.match(e2e, /pagePlanVersion/);
        },
      },
      {
        criterion:
          "runtime mode layer 가 summarizer implementation 선택을 한 경계에서 결정한다.",
        verify() {
          const runtime = readFromRoot(
            "apps/api/src/ai-summarizer/ai-summarizer-runtime.service.ts",
          );
          const controller = readFromRoot("apps/api/src/app.controller.ts");

          assert.match(runtime, /resolveMode/);
          assert.match(runtime, /getSummarizer/);
          assert.match(runtime, /OPENAI_API_KEY \? 'live' : 'mock'/);
          assert.match(controller, /@Get\('demo\/:fixtureId\/artifacts'\)/);
          assert.match(controller, /getDemoArtifacts/);
        },
      },
    ],
  },
  "APP-002D": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "web이 txt-only, txt-plus-photo demo selector를 같은 fixture ID 기준으로 노출한다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );

          assert.match(homePage, /getDemoFixture\("txt-only"\)/);
          assert.match(homePage, /getDemoFixture\("txt-photo"\)/);
          assert.match(homePage, /href: `\/demo\/\$\{fixture\.fixture\.id\}`/);
          assert.match(demoPage, /getDemoFixture\(demoId\)/);
        },
      },
      {
        criterion:
          "web UI에 effective AI mode와 effective Book Print mode가 드러난다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );

          assert.match(homePage, /AI effective/);
          assert.match(homePage, /BookPrint effective/);
          assert.match(demoPage, /AI effective/);
          assert.match(demoPage, /BookPrint effective/);
        },
      },
      {
        criterion:
          "fixture와 runtime 정보는 API 또는 shared metadata를 통해 소비되고, 중복 하드코딩되지 않는다.",
        verify() {
          const demoApi = readFromRoot("apps/web/src/lib/demo-api.ts");
          const homePage = readFromRoot("apps/web/src/app/page.tsx");
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );

          assert.ok(
            fs.existsSync(path.join(rootDir, "apps/web/src/lib/demo-api.ts")),
          );
          assert.match(demoApi, /\/api\/demo\/\$\{fixtureId\}/);
          assert.match(homePage, /getDemoFixture/);
          assert.match(demoPage, /getDemoFixture/);
          assert.doesNotMatch(homePage, /AI_MODE \?\?/);
          assert.doesNotMatch(homePage, /BOOKPRINT_MODE \?\?/);
        },
      },
    ],
  },
  "APP-003": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "API가 Kakao export fixture(txt/csv)를 구조화된 메시지로 파싱하고 raw source와 parsed artifact를 함께 저장한다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const rawSourceService = readFromRoot(
            "apps/api/src/kakao-import/kakao-raw-source.service.ts",
          );
          const pipelineService = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.ts",
          );
          const pipelineSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.spec.ts",
          );

          assert.match(schema, /model RawSource/);
          assert.match(schema, /model ParsedArtifact/);
          assert.match(rawSourceService, /artifactType: 'normalized_messages'/);
          assert.match(pipelineService, /artifactType: 'normalized_messages'/);
          assert.match(pipelineService, /artifactType: 'derived_episodes'/);
          assert.match(pipelineSpec, /txt-photo\/chat\.txt/);
          assert.match(pipelineSpec, /macos-export\.csv/);
        },
      },
      {
        criterion:
          "episode가 날짜 기준으로 그룹핑되고 photo matching과 draft 연결 정보를 가진다.",
        verify() {
          const episodeTypes = readFromRoot(
            "apps/api/src/episodes/episode.types.ts",
          );
          const pipelineService = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.ts",
          );
          const pipelineSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.spec.ts",
          );

          assert.match(episodeTypes, /export type ConnectedEpisode/);
          assert.match(episodeTypes, /draftSeedId: string/);
          assert.match(episodeTypes, /episodeOrder: number/);
          assert.match(pipelineService, /private connectEpisodes/);
          assert.match(
            pipelineService,
            /draftSeedId = `draft-\$\{rawSource.id\}`/,
          );
          assert.match(pipelineSpec, /draftConnection:/);
          assert.match(pipelineSpec, /heroPhotoAssetId: 'txt-photo-photo-02'/);
        },
      },
      {
        criterion: "이 변환 경로가 자동화 테스트로 덮여 있다.",
        verify() {
          const pipelineSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.spec.ts",
          );
          const app003cDoc = readFromRoot("docs/tasks/APP-003C.md");

          assert.match(
            pipelineSpec,
            /KakaoArtifactPipelineService integration/,
          );
          assert.match(pipelineSpec, /toHaveLength\(12\)/);
          assert.match(pipelineSpec, /toHaveLength\(8\)/);
          assert.match(app003cDoc, /pnpm task:verify APP-003C/);
        },
      },
    ],
  },
  "APP-003A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "API 또는 서비스가 Kakao export fixture(txt/csv)를 raw source record로 수용한다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const rawSourceService = readFromRoot(
            "apps/api/src/kakao-import/kakao-raw-source.service.ts",
          );
          const rawSourceSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-raw-source.service.spec.ts",
          );

          assert.match(schema, /model RawSource/);
          assert.match(schema, /provider\s+String/);
          assert.match(schema, /originKind\s+String/);
          assert.match(
            rawSourceService,
            /async ingestFixture\(filePath: string\)/,
          );
          assert.match(rawSourceService, /async ingestRawSource/);
          assert.match(rawSourceSpec, /macos-export\.csv/);
          assert.match(rawSourceSpec, /windows-export\.txt/);
          assert.match(rawSourceSpec, /originKind\)\.toBe\('fixture'\)/);
          assert.match(rawSourceSpec, /originKind\)\.toBe\('upload'\)/);
        },
      },
      {
        criterion:
          "Kakao export fixture(txt/csv)가 발화자/시간/본문 기준의 구조화 메시지로 파싱된다.",
        verify() {
          const parser = readFromRoot(
            "apps/api/src/kakao-import/kakao-export-parser.service.ts",
          );
          const parserTypes = readFromRoot(
            "apps/api/src/kakao-import/kakao-export.types.ts",
          );
          const parserSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-export-parser.service.spec.ts",
          );

          assert.match(parser, /parseCsvExport/);
          assert.match(parser, /parseTxtExport/);
          assert.match(parser, /speaker:/);
          assert.match(parser, /sentAt:/);
          assert.match(parser, /text:/);
          assert.match(parserTypes, /export type ParsedKakaoMessage/);
          assert.match(parserTypes, /kind: KakaoMessageKind/);
          assert.match(parserSpec, /parses the macOS CSV export sample/);
          assert.match(parserSpec, /parses the Windows TXT export sample/);
          assert.match(parserSpec, /source:\s*\{\s*format: 'csv',/);
          assert.match(parserSpec, /source:\s*\{\s*format: 'txt',/);
        },
      },
      {
        criterion:
          "raw source와 parsed artifact의 연결 정보가 persistence 경로에 남는다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const rawSourceService = readFromRoot(
            "apps/api/src/kakao-import/kakao-raw-source.service.ts",
          );
          const rawSourceSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-raw-source.service.spec.ts",
          );

          assert.match(schema, /model ParsedArtifact/);
          assert.match(schema, /rawSourceId\s+String/);
          assert.match(schema, /rawSource\s+RawSource @relation/);
          assert.match(rawSourceService, /parsedArtifacts:\s*\{\s*create:/s);
          assert.match(
            rawSourceService,
            /include:\s*\{\s*parsedArtifacts: true/s,
          );
          assert.match(rawSourceSpec, /parsedArtifact\.rawSourceId/);
          assert.match(rawSourceSpec, /result\.parsedArtifact\.rawSourceId/);
        },
      },
    ],
  },
  "APP-003B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "같은 calendar date의 구조화 메시지는 하나의 episode로 그룹핑되고, MVP에서는 시간 간격 기반 추가 분할을 하지 않는다.",
        verify() {
          const episodeService = readFromRoot(
            "apps/api/src/episodes/episode-grouping.service.ts",
          );
          const episodeSpec = readFromRoot(
            "apps/api/src/episodes/episode-grouping.service.spec.ts",
          );

          assert.match(episodeService, /groupEpisodes/);
          assert.match(episodeService, /calendarDate/);
          assert.match(
            episodeSpec,
            /groups the txt-only fixture by calendar date/,
          );
          assert.match(episodeSpec, /'2023-08-12'/);
          assert.match(episodeSpec, /kakao-txt-0005/);
          assert.match(episodeSpec, /kakao-txt-0012/);
        },
      },
      {
        criterion:
          "photo asset은 `photoDate === episodeDate` 규칙으로만 매칭된다.",
        verify() {
          const photoIndex = readFromRoot(
            "fixtures/photos/txt-photo/index.json",
          );
          const fixturesService = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );
          const episodeService = readFromRoot(
            "apps/api/src/episodes/episode-grouping.service.ts",
          );
          const episodeSpec = readFromRoot(
            "apps/api/src/episodes/episode-grouping.service.spec.ts",
          );

          assert.match(photoIndex, /"photoDate": "2023-08-11"/);
          assert.match(photoIndex, /"photoDate": "2023-08-12"/);
          assert.match(fixturesService, /getFixturePhotoAssets/);
          assert.match(episodeService, /photoAsset\.photoDate === episodeDate/);
          assert.match(episodeSpec, /heroPhotoAssetId: 'txt-photo-photo-02'/);
        },
      },
      {
        criterion:
          "episode 출력은 최소 `episodeDate`, `messageIds`, `heroPhotoAssetId`, `matchedPhotoAssetIds`, `estimatedPageCount` 필드를 가진다.",
        verify() {
          const episodeTypes = readFromRoot(
            "apps/api/src/episodes/episode.types.ts",
          );
          const episodeSpec = readFromRoot(
            "apps/api/src/episodes/episode-grouping.service.spec.ts",
          );

          assert.match(episodeTypes, /episodeDate: string/);
          assert.match(episodeTypes, /messageIds: string\[]/);
          assert.match(episodeTypes, /heroPhotoAssetId: string \| null/);
          assert.match(episodeTypes, /matchedPhotoAssetIds: string\[]/);
          assert.match(episodeTypes, /estimatedPageCount: number/);
          assert.match(episodeSpec, /estimatedPageCount: 2/);
          assert.match(episodeSpec, /matchedPhotoAssetIds:/);
        },
      },
    ],
  },
  "APP-003C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`deriveArtifactsForSource(sourceId)` 서비스 entrypoint가 raw source -> parsed messages -> episodes 저장까지 수행한다.",
        verify() {
          const pipelineService = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.ts",
          );
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const pipelineSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.spec.ts",
          );

          assert.match(pipelineService, /async deriveArtifactsForSource/);
          assert.match(pipelineService, /parsedArtifact\.upsert/);
          assert.match(pipelineService, /artifactType: 'normalized_messages'/);
          assert.match(pipelineService, /artifactType: 'derived_episodes'/);
          assert.match(schema, /@@unique\(\[rawSourceId, artifactType\]\)/);
          assert.match(
            pipelineSpec,
            /derives normalized messages and episode artifacts/,
          );
        },
      },
      {
        criterion:
          "fixture -> messages -> episodes -> persistence 경로가 integration test로 덮인다.",
        verify() {
          const pipelineSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.spec.ts",
          );

          assert.match(
            pipelineSpec,
            /KakaoArtifactPipelineService integration/,
          );
          assert.match(pipelineSpec, /ingestFixture/);
          assert.match(pipelineSpec, /txt-photo\/chat\.txt/);
          assert.match(pipelineSpec, /derived_episodes/);
          assert.match(pipelineSpec, /normalized_messages/);
        },
      },
      {
        criterion:
          "parser/grouping 회귀는 `message count`, `episode count`, `heroPhotoAssetId` 차이로 테스트 실패가 난다.",
        verify() {
          const pipelineSpec = readFromRoot(
            "apps/api/src/kakao-import/kakao-artifact-pipeline.service.spec.ts",
          );

          assert.match(pipelineSpec, /toHaveLength\(12\)/);
          assert.match(pipelineSpec, /toHaveLength\(2\)/);
          assert.match(pipelineSpec, /heroPhotoAssetId: 'txt-photo-photo-02'/);
          assert.match(pipelineSpec, /toHaveLength\(8\)/);
          assert.match(pipelineSpec, /heroPhotoAssetId\)\.toBeNull/);
        },
      },
    ],
  },
  "APP-004": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "웹앱이 draft 목록과 상세 페이지를 제공하고 허용된 수정 범위를 각 편집 섹션으로 나눠 렌더링한다.",
        verify() {
          const listPage = readFromRoot("apps/web/src/app/drafts/page.tsx");
          const detailPage = readFromRoot(
            "apps/web/src/app/drafts/[draftId]/page.tsx",
          );
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/app/drafts/page.tsx"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/app/drafts/[draftId]/page.tsx"),
            ),
          );
          assert.match(listPage, /DraftCard/);
          assert.match(detailPage, /DraftDetailEditorClient/);
          assert.match(detailClient, /id="draft-title-section"/);
          assert.match(detailClient, /id="draft-summary-section"/);
          assert.match(detailClient, /id="draft-photo-section"/);
          assert.match(detailClient, /id="draft-page-type-section"/);
          assert.match(detailClient, /id="draft-hidden-state-section"/);
        },
      },
      {
        criterion:
          "title, summary, hero photo, page type, hidden state에 대해 field-level edit provenance가 남는다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const shell = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-review-shell.tsx",
          );
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(draftApi, /export type DraftUserEditedState/);
          assert.match(draftApi, /"heroPhoto"/);
          assert.match(draftApi, /"pageType"/);
          assert.match(shell, /직접 수정/);
          assert.match(shell, /AI 생성/);
          assert.match(detailClient, /draftState\.userEdited\.title/);
          assert.match(detailClient, /draftState\.userEdited\.summary/);
          assert.match(detailClient, /draftState\.userEdited\.heroPhoto/);
          assert.match(detailClient, /draftState\.userEdited\.pageType/);
          assert.match(detailClient, /draftState\.userEdited\.hidden/);
        },
      },
      {
        criterion:
          "draft 재생성은 preserve_user_edits 정책으로 동작해 직접 수정한 필드를 덮어쓰지 않는다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(draftApi, /buildDraftRegenerationRequest/);
          assert.match(draftApi, /preserveUserEdits: true/);
          assert.match(detailClient, /function regenerateDraft/);
          assert.match(
            detailClient,
            /title: previous\.userEdited\.title \? previous\.title : suggestion\.title/,
          );
          assert.match(
            detailClient,
            /summary: previous\.userEdited\.summary \? previous\.summary : suggestion\.summary/,
          );
          assert.match(
            detailClient,
            /heroPhotoLabel: previous\.userEdited\.heroPhoto/,
          );
          assert.match(
            detailClient,
            /pageType: previous\.userEdited\.pageType \? previous\.pageType : suggestion\.pageType/,
          );
          assert.match(
            detailClient,
            /hidden: previous\.userEdited\.hidden \? previous\.hidden : suggestion\.hidden/,
          );
        },
      },
    ],
  },
  "APP-004A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`GET /drafts`에 대응하는 목록 화면과 `GET /drafts/[id]`에 대응하는 상세 화면이 존재한다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const listPage = readFromRoot("apps/web/src/app/drafts/page.tsx");
          const detailPage = readFromRoot(
            "apps/web/src/app/drafts/[draftId]/page.tsx",
          );

          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/app/drafts/page.tsx"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/app/drafts/[draftId]/page.tsx"),
            ),
          );
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/lib/draft-review-api.ts"),
            ),
          );
          assert.match(draftApi, /export const getDraftSummaries/);
          assert.match(draftApi, /export const getDraftById/);
          assert.match(listPage, /export default async function DraftListPage/);
          assert.match(listPage, /DraftRouteFrame active="list"/);
          assert.match(
            detailPage,
            /export default async function DraftDetailPage/,
          );
          assert.match(detailPage, /DraftRouteFrame active="detail"/);
        },
      },
      {
        criterion:
          "상세 화면은 제목, 요약, 대표 사진, 페이지 타입, hidden 상태 편집 영역을 각각 별도 섹션으로 렌더링한다.",
        verify() {
          const detailPage = readFromRoot(
            "apps/web/src/app/drafts/[draftId]/page.tsx",
          );

          assert.match(detailPage, /title="제목"/);
          assert.match(detailPage, /title="요약"/);
          assert.match(detailPage, /title="대표 사진"/);
          assert.match(detailPage, /title="페이지 타입"/);
          assert.match(detailPage, /title="hidden 상태"/);
          assert.match(detailPage, /id="draft-title-section"/);
          assert.match(detailPage, /id="draft-summary-section"/);
          assert.match(detailPage, /id="draft-photo-section"/);
          assert.match(detailPage, /id="draft-page-type-section"/);
          assert.match(detailPage, /id="draft-hidden-state-section"/);
        },
      },
      {
        criterion:
          "loading, empty, error 상태가 각 화면에서 독립적으로 렌더링된다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const listPage = readFromRoot("apps/web/src/app/drafts/page.tsx");
          const detailPage = readFromRoot(
            "apps/web/src/app/drafts/[draftId]/page.tsx",
          );
          const listLoading = readFromRoot(
            "apps/web/src/app/drafts/loading.tsx",
          );
          const listError = readFromRoot("apps/web/src/app/drafts/error.tsx");
          const detailLoading = readFromRoot(
            "apps/web/src/app/drafts/[draftId]/loading.tsx",
          );
          const detailError = readFromRoot(
            "apps/web/src/app/drafts/[draftId]/error.tsx",
          );

          assert.match(draftApi, /resolveDraftRouteMockState/);
          assert.match(
            draftApi,
            /normalized === "empty" \|\| normalized === "error"/,
          );
          assert.match(listPage, /tone="empty"/);
          assert.match(detailPage, /tone="empty"/);
          assert.match(listLoading, /DraftStateCard/);
          assert.match(listError, /DraftStateCard/);
          assert.match(detailLoading, /DraftStateCard/);
          assert.match(detailError, /DraftStateCard/);
        },
      },
    ],
  },
  "APP-004B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "draft/page 상태는 `userEdited.title`, `userEdited.summary`, `userEdited.heroPhoto`, `userEdited.pageType`, `userEdited.hidden` 키를 가진다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(
            draftApi,
            /export type DraftUserEditedState = Record<DraftEditableField, boolean>/,
          );
          assert.match(draftApi, /title: false|title: true/);
          assert.match(draftApi, /summary: false|summary: true/);
          assert.match(draftApi, /heroPhoto: false|heroPhoto: true/);
          assert.match(draftApi, /pageType: false|pageType: true/);
          assert.match(draftApi, /hidden: false|hidden: true/);
          assert.match(
            detailClient,
            /userEdited: \{ \.\.\.draft\.userEdited \}/,
          );
          assert.match(detailClient, /draftState\.userEdited\.title/);
          assert.match(detailClient, /draftState\.userEdited\.summary/);
          assert.match(detailClient, /draftState\.userEdited\.heroPhoto/);
          assert.match(detailClient, /draftState\.userEdited\.pageType/);
          assert.match(detailClient, /draftState\.userEdited\.hidden/);
        },
      },
      {
        criterion:
          "UI는 각 필드 옆에 `AI 생성` 또는 `직접 수정` 배지를 표시한다.",
        verify() {
          const shell = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-review-shell.tsx",
          );
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(shell, /직접 수정/);
          assert.match(shell, /AI 생성/);
          assert.match(
            detailClient,
            /badge={<DraftFieldStatusBadge edited={draftState\.userEdited\.title} \/>}/,
          );
          assert.match(
            detailClient,
            /badge={<DraftFieldStatusBadge edited={draftState\.userEdited\.summary} \/>}/,
          );
          assert.match(
            detailClient,
            /badge={<DraftFieldStatusBadge edited={draftState\.userEdited\.heroPhoto} \/>}/,
          );
          assert.match(
            detailClient,
            /badge={<DraftFieldStatusBadge edited={draftState\.userEdited\.pageType} \/>}/,
          );
          assert.match(
            detailClient,
            /badge={<DraftFieldStatusBadge edited={draftState\.userEdited\.hidden} \/>}/,
          );
        },
      },
      {
        criterion:
          "편집 액션 이후 해당 필드의 `userEdited.<field>` 값이 `true`로 바뀐다.",
        verify() {
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(detailClient, /function updateDraftState/);
          assert.match(detailClient, /\[field\]: true/);
          assert.match(detailClient, /updateDraftState\("title"/);
          assert.match(detailClient, /updateDraftState\("summary"/);
          assert.match(detailClient, /updateDraftState\("heroPhoto"/);
          assert.match(detailClient, /updateDraftState\("pageType"/);
          assert.match(detailClient, /updateDraftState\("hidden"/);
        },
      },
    ],
  },
  "APP-004C": {
    status: "implemented",
    criteria: [
      {
        criterion: "draft 상세에서 `재생성` 액션을 수행할 수 있다.",
        verify() {
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(detailClient, /function regenerateDraft/);
          assert.match(
            detailClient,
            /<Button onClick={regenerateDraft} disabled={isPending}>/,
          );
          assert.match(detailClient, /재생성/);
        },
      },
      {
        criterion:
          "재생성 요청은 `draftId`와 `preserveUserEdits: true`를 포함한다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(draftApi, /export type DraftRegenerationRequest/);
          assert.match(draftApi, /draftId: string/);
          assert.match(draftApi, /preserveUserEdits: true/);
          assert.match(draftApi, /buildDraftRegenerationRequest/);
          assert.match(
            detailClient,
            /buildDraftRegenerationRequest\(draft\.id\)/,
          );
          assert.match(detailClient, /setLastRegenerationRequest\(request\)/);
        },
      },
      {
        criterion:
          "재생성 이후 `userEdited=true`였던 title/summary/heroPhoto/pageType/hidden 값은 그대로 유지된다.",
        verify() {
          const detailClient = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );

          assert.match(
            detailClient,
            /title: previous\.userEdited\.title \? previous\.title : suggestion\.title/,
          );
          assert.match(
            detailClient,
            /summary: previous\.userEdited\.summary \? previous\.summary : suggestion\.summary/,
          );
          assert.match(
            detailClient,
            /heroPhotoLabel: previous\.userEdited\.heroPhoto/,
          );
          assert.match(
            detailClient,
            /pageType: previous\.userEdited\.pageType \? previous\.pageType : suggestion\.pageType/,
          );
          assert.match(
            detailClient,
            /hidden: previous\.userEdited\.hidden \? previous\.hidden : suggestion\.hidden/,
          );
          assert.match(
            detailClient,
            /hiddenNote: previous\.userEdited\.hidden \|\| hiddenNoteEdited/,
          );
        },
      },
    ],
  },
  "APP-005": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "이메일+비밀번호 기반 member 로그인과 로그아웃 흐름이 존재한다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const serviceSpec = readFromRoot(
            "apps/api/src/customer/customer-access.service.spec.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(controller, /@Post\('account\/login'\)/);
          assert.match(controller, /@Post\('account\/logout'\)/);
          assert.match(service, /async login/);
          assert.match(service, /async logout/);
          assert.match(
            serviceSpec,
            /returns authenticated session data after login/,
          );
          assert.match(serviceSpec, /deletes the customer session on logout/);
          assert.match(
            customerE2e,
            /revokes the current member session on logout/,
          );
        },
      },
      {
        criterion:
          "`CustomerAccount`, `CustomerSession`, `GuestSession` 저장 구조가 존재한다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );

          assert.match(schema, /model CustomerAccount/);
          assert.match(schema, /model CustomerSession/);
          assert.match(schema, /model GuestSession/);
          assert.match(service, /prisma\.customerAccount/);
          assert.match(service, /prisma\.customerSession/);
          assert.match(service, /prisma\.guestSession/);
        },
      },
      {
        criterion:
          "`Draft`와 `BookOrder`는 `customerId` 또는 `guestSessionId` 중 하나로만 소유권을 가진다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const prismaService = readFromRoot(
            "apps/api/src/prisma/prisma.service.ts",
          );
          const prismaServiceSpec = readFromRoot(
            "apps/api/src/prisma/prisma.service.spec.ts",
          );

          assert.match(schema, /model Draft/);
          assert.match(schema, /customerId\s+String\?/);
          assert.match(schema, /guestSessionId\s+String\?/);
          assert.match(schema, /model BookOrder/);
          assert.match(prismaService, /draft_customer_or_guest_owner/);
          assert.match(prismaService, /book_order_customer_or_guest_owner/);
          assert.match(
            prismaService,
            /CHECK \(num_nonnulls\("customerId", "guestSessionId"\) = 1\) NOT VALID/,
          );
          assert.match(
            prismaServiceSpec,
            /applies xor ownership constraints to draft and book order tables/,
          );
          assert.match(
            prismaServiceSpec,
            /logs a warning instead of throwing when ownership bootstrap fails/,
          );
        },
      },
      {
        criterion:
          "`/api/account/**`는 member session이 없으면 401을 반환하고, guest flow는 이 제약을 받지 않는다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(controller, /@Get\('account\/session'\)/);
          assert.match(controller, /@Get\('account\/books'\)/);
          assert.match(controller, /@Get\('account\/orders'\)/);
          assert.match(service, /member session required/);
          assert.match(customerE2e, /expect\(401\)/);
          assert.match(controller, /@Post\('orders\/lookup'\)/);
        },
      },
    ],
  },
  "APP-005A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`CustomerAccount`는 `id`, `email`, `passwordHash`, `createdAt`, `updatedAt` 필드를 가진다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );

          assert.match(schema, /model CustomerAccount/);
          assert.match(schema, /id\s+String\s+@id/);
          assert.match(schema, /email\s+String\s+@unique/);
          assert.match(schema, /passwordHash\s+String/);
          assert.match(schema, /createdAt\s+DateTime\s+@default\(now\(\)\)/);
          assert.match(schema, /updatedAt\s+DateTime\s+@updatedAt/);
          assert.match(service, /prisma\.customerAccount/);
        },
      },
      {
        criterion:
          "`CustomerSession`은 `sessionToken`, `customerId`, `expiresAt` 필드를 가진다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );

          assert.match(schema, /model CustomerSession/);
          assert.match(schema, /sessionToken\s+String\s+@unique/);
          assert.match(schema, /customerId\s+String/);
          assert.match(schema, /expiresAt\s+DateTime/);
          assert.match(service, /prisma\.customerSession\.create/);
          assert.match(service, /prisma\.customerSession\.deleteMany/);
        },
      },
      {
        criterion:
          "비밀번호는 평문이 아니라 hash로 저장되고, 로그인/로그아웃이 `CustomerSession` 발급/삭제를 수행한다.",
        verify() {
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const serviceSpec = readFromRoot(
            "apps/api/src/customer/customer-access.service.spec.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(service, /private hashPassword/);
          assert.match(service, /crypto\.scryptSync/);
          assert.match(service, /private verifyPassword/);
          assert.match(service, /existingDemoAccount/);
          assert.match(
            service,
            /findUnique\(\{\s*where:\s*\{\s*email: 'member@example\.com'/s,
          );
          assert.doesNotMatch(service, /customerAccount\.upsert/);
          assert.match(
            service,
            /sessionToken = `session_\$\{crypto\.randomUUID\(\)\}`/,
          );
          assert.match(
            serviceSpec,
            /stores a password hash instead of plain text on register/,
          );
          assert.match(
            serviceSpec,
            /does not overwrite an existing member password during demo seed setup/,
          );
          assert.match(serviceSpec, /deletes the customer session on logout/);
          assert.match(
            customerE2e,
            /revokes the current member session on logout/,
          );
          assert.match(
            customerE2e,
            /supports self-service member registration without exposing passwordHash/,
          );
        },
      },
    ],
  },
  "APP-005B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`GuestSession`은 `browserKey`, `createdAt`, `updatedAt` 필드를 가진다.",
        verify() {
          const schema = readFromRoot("apps/api/prisma/schema.prisma");
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );

          assert.match(schema, /model GuestSession/);
          assert.match(schema, /browserKey\s+String\s+@unique/);
          assert.match(schema, /createdAt\s+DateTime\s+@default\(now\(\)\)/);
          assert.match(schema, /updatedAt\s+DateTime\s+@updatedAt/);
          assert.match(service, /private shouldSeedDemoGuestSessions/);
          assert.match(service, /process\.env\.NODE_ENV === 'test'/);
          assert.match(service, /guest-session-demo/);
          assert.match(service, /guest-session-previous/);
        },
      },
      {
        criterion:
          "guest draft/order 요청은 `x-guest-session-token`으로 현재 브라우저 세션을 식별한다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );

          assert.match(
            controller,
            /@Headers\('x-guest-session-token'\) guestSessionToken/,
          );
          assert.match(controller, /register\(/);
          assert.match(controller, /login\(/);
          assert.match(service, /claimGuestArtifacts\(/);
          assert.match(service, /guestSessionToken\?: string/);
        },
      },
      {
        criterion:
          "회원 가입/로그인 시 `x-guest-session-token`으로 전달된 현재 세션의 draft/order만 계정으로 이관되고, 이전 guest 주문은 이관되지 않는다.",
        verify() {
          const serviceSpec = readFromRoot(
            "apps/api/src/customer/customer-access.service.spec.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );

          assert.match(
            serviceSpec,
            /claims the current guest session artifacts on login/,
          );
          assert.match(
            serviceSpec,
            /claims only the current guest session artifacts on register/,
          );
          assert.match(serviceSpec, /GUEST-CURRENT-001/);
          assert.match(serviceSpec, /GUEST-PREVIOUS-001/);
          assert.match(customerE2e, /GUEST-CURRENT-001/);
          assert.match(customerE2e, /GUEST-PREVIOUS-001/);
          assert.match(
            service,
            /this\.guestSessions\.delete\(guestSession\.browserKey\)/,
          );
          assert.match(
            service,
            /if \(!this\.shouldSeedDemoGuestSessions\(\)\) \{\s*return;\s*\}/s,
          );
        },
      },
    ],
  },
  "APP-005C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`POST /api/account/register`는 `{ email, password }` body를 받고 `{ customer, claimedGuestSession }`를 반환한다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(controller, /@Post\('account\/register'\)/);
          assert.match(
            controller,
            /@Body\(\) body: \{ email\?: string; password\?: string \}/,
          );
          assert.match(
            service,
            /return \{\s*customer:\s*\{\s*id: account\.id,\s*email: account\.email,\s*\},\s*claimedGuestSession,/s,
          );
          assert.match(
            customerE2e,
            /supports self-service member registration without exposing passwordHash/,
          );
        },
      },
      {
        criterion:
          "`POST /api/account/login`은 `{ email, password }` body와 선택적 `x-guest-session-token` header를 받고 `{ sessionToken, customer, historyCounts, claimedGuestSession }`를 반환한다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(controller, /@Post\('account\/login'\)/);
          assert.match(
            controller,
            /@Headers\('x-guest-session-token'\) guestSessionToken/,
          );
          assert.match(service, /sessionToken: session\.sessionToken/);
          assert.match(service, /historyCounts:/);
          assert.match(service, /claimedGuestSession,/);
          assert.match(
            customerE2e,
            /supports member login\/session\/history and claims the current guest session/,
          );
        },
      },
      {
        criterion:
          "`POST /api/account/logout`, `GET /api/account/session`, `GET /api/account/books`, `GET /api/account/orders`가 존재하고 member session 없이는 401을 반환한다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const serviceSpec = readFromRoot(
            "apps/api/src/customer/customer-access.service.spec.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(controller, /@Post\('account\/logout'\)/);
          assert.match(controller, /@Get\('account\/session'\)/);
          assert.match(controller, /@Get\('account\/books'\)/);
          assert.match(controller, /@Get\('account\/orders'\)/);
          assert.match(
            service,
            /throw new UnauthorizedException\('member session required'\)/,
          );
          assert.match(
            serviceSpec,
            /blocks account session lookup without a session token/,
          );
          assert.match(
            serviceSpec,
            /blocks member-only history without a session token/,
          );
          assert.match(
            customerE2e,
            /returns 401 for account session lookup without a member session/,
          );
          assert.match(
            customerE2e,
            /\.get\('\/api\/account\/session'\)\.expect\(401\)/,
          );
        },
      },
    ],
  },
  "APP-006": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`/account/login`, `/account/books`, `/account/orders`, `/orders/lookup` 화면이 각각 로그인 entry, member history, guest lookup 역할로 실제 동작한다.",
        verify() {
          const loginPage = readFromRoot(
            "apps/web/src/app/account/login/page.tsx",
          );
          const booksPage = readFromRoot(
            "apps/web/src/app/account/books/page.tsx",
          );
          const ordersPage = readFromRoot(
            "apps/web/src/app/account/orders/page.tsx",
          );
          const guestLookupPage = readFromRoot(
            "apps/web/src/app/orders/lookup/page.tsx",
          );
          const authClient = readFromRoot(
            "apps/web/src/app/account/login/_components/account-auth-form-client.tsx",
          );
          const historyClient = readFromRoot(
            "apps/web/src/app/account/_components/account-history-client.tsx",
          );
          const guestLookupClient = readFromRoot(
            "apps/web/src/app/orders/lookup/_components/orders-lookup-client.tsx",
          );

          assert.match(loginPage, /AccountAuthFormClient/);
          assert.match(booksPage, /AccountHistoryClient resource="books"/);
          assert.match(ordersPage, /AccountHistoryClient resource="orders"/);
          assert.match(guestLookupPage, /OrdersLookupClient/);
          assert.match(authClient, /회원 로그인/);
          assert.match(historyClient, /Member history/);
          assert.match(guestLookupClient, /비회원 주문 조회/);
        },
      },
      {
        criterion:
          "회원은 저장된 member session으로 `/api/account/books`, `/api/account/orders` 응답을 다시 볼 수 있다.",
        verify() {
          const authApi = readFromRoot("apps/web/src/lib/account-auth-api.ts");
          const historyApi = readFromRoot(
            "apps/web/src/lib/account-history-api.ts",
          );
          const authClient = readFromRoot(
            "apps/web/src/app/account/login/_components/account-auth-form-client.tsx",
          );
          const historyClient = readFromRoot(
            "apps/web/src/app/account/_components/account-history-client.tsx",
          );

          assert.match(authApi, /MEMBER_SESSION_STORAGE_KEY/);
          assert.match(
            authClient,
            /window\.localStorage\.setItem\(\s*MEMBER_SESSION_STORAGE_KEY/,
          );
          assert.match(authClient, /router\.push\("\/account\/books"\)/);
          assert.match(historyApi, /fetchAccountBooks/);
          assert.match(historyApi, /fetchAccountOrders/);
          assert.match(historyApi, /x-session-token/);
          assert.match(
            historyClient,
            /member session으로 `\/api\/account\/books` 응답/,
          );
          assert.match(
            historyClient,
            /member session으로 `\/api\/account\/orders` 응답/,
          );
        },
      },
      {
        criterion:
          "비회원은 `orderNumber + lookupCode`로 `/api/orders/lookup` 응답을 다시 확인할 수 있다.",
        verify() {
          const guestLookupApi = readFromRoot(
            "apps/web/src/lib/order-lookup-api.ts",
          );
          const guestLookupClient = readFromRoot(
            "apps/web/src/app/orders/lookup/_components/orders-lookup-client.tsx",
          );

          assert.match(guestLookupApi, /\/api\/orders\/lookup/);
          assert.match(guestLookupApi, /orderNumber/);
          assert.match(guestLookupApi, /lookupCode/);
          assert.match(guestLookupClient, /orderNumberValue/);
          assert.match(guestLookupClient, /lookupCodeValue/);
          assert.match(guestLookupClient, /Guest lookup payload/);
          assert.match(guestLookupClient, /`\/api\/orders\/lookup` 응답 필드/);
        },
      },
      {
        criterion:
          "guest/member 재방문 규칙과 unauthenticated 안내 문구가 각 화면의 실제 상태와 맞게 포함된다.",
        verify() {
          const authClient = readFromRoot(
            "apps/web/src/app/account/login/_components/account-auth-form-client.tsx",
          );
          const historyClient = readFromRoot(
            "apps/web/src/app/account/_components/account-history-client.tsx",
          );
          const guestLookupClient = readFromRoot(
            "apps/web/src/app/orders/lookup/_components/orders-lookup-client.tsx",
          );

          assert.match(authClient, /guestSessionToken/);
          assert.match(
            authClient,
            /member session 기준으로 내 책과 내 주문 화면으로 이동합니다/,
          );
          assert.match(
            historyClient,
            /stale member session은 정리되고 `\/account\/login`으로 이동합니다/,
          );
          assert.match(historyClient, /로그인 화면으로 이동하는 중입니다/);
          assert.match(
            guestLookupClient,
            /member session 없이 customer-facing summary만 노출합니다/,
          );
          assert.match(guestLookupClient, /주문 정보를 찾을 수 없습니다/);
          assert.match(guestLookupClient, /주문 정보를 불러오는 중입니다/);
        },
      },
    ],
  },
  "APP-006A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`/account/login` 화면에 `email`, `password` 입력과 `로그인`, `회원가입` 제출 액션이 존재한다.",
        verify() {
          const page = readFromRoot("apps/web/src/app/account/login/page.tsx");
          const client = readFromRoot(
            "apps/web/src/app/account/login/_components/account-auth-form-client.tsx",
          );

          assert.match(page, /AccountAuthFormClient/);
          assert.match(client, /name="email"/);
          assert.match(client, /name="password"/);
          assert.match(client, /type="submit"/);
          assert.match(client, /value="login"/);
          assert.match(client, /value="register"/);
          assert.match(client, /"로그인"/);
          assert.match(client, /"회원가입"/);
        },
      },
      {
        criterion:
          "로그인 성공 시 `sessionToken`은 `localStorage.memberSessionToken`에 저장되고 `/account/books`로 이동하며, 회원가입 성공 시에는 `/account/login`에서 로그인 유도 메시지를 표시한다.",
        verify() {
          const client = readFromRoot(
            "apps/web/src/app/account/login/_components/account-auth-form-client.tsx",
          );
          const api = readFromRoot("apps/web/src/lib/account-auth-api.ts");

          assert.match(
            api,
            /MEMBER_SESSION_STORAGE_KEY = "memberSessionToken"/,
          );
          assert.match(api, /export async function registerMember/);
          assert.match(api, /export async function loginMember/);
          assert.match(
            client,
            /window\.localStorage\.setItem\(\s*MEMBER_SESSION_STORAGE_KEY,/s,
          );
          assert.match(client, /response\.sessionToken/);
          assert.match(client, /router\.push\("\/account\/books"\)/);
          assert.match(client, /회원가입이 완료되었습니다\./);
          assert.match(client, /if \(intent === "register"\)/);
        },
      },
      {
        criterion:
          "`localStorage.guestSessionToken`이 있으면 로그인/가입 요청에 `x-guest-session-token`으로 함께 전달한다.",
        verify() {
          const client = readFromRoot(
            "apps/web/src/app/account/login/_components/account-auth-form-client.tsx",
          );
          const api = readFromRoot("apps/web/src/lib/account-auth-api.ts");

          assert.match(api, /GUEST_SESSION_STORAGE_KEY = "guestSessionToken"/);
          assert.match(
            client,
            /window\.localStorage\.getItem\(\s*GUEST_SESSION_STORAGE_KEY,\s*\)/s,
          );
          assert.match(
            api,
            /headers\["x-guest-session-token"\] = guestSessionToken/,
          );
          assert.match(api, /"\/api\/account\/register"/);
          assert.match(api, /"\/api\/account\/login"/);
        },
      },
    ],
  },
  "APP-006B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`/account/books`, `/account/orders`는 `localStorage.memberSessionToken`을 읽어 각각 `/api/account/books`, `/api/account/orders`를 호출하고 `id`, `title`, `status`, `updatedAt` / `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep` 필드를 렌더링한다.",
        verify() {
          const booksPage = readFromRoot(
            "apps/web/src/app/account/books/page.tsx",
          );
          const ordersPage = readFromRoot(
            "apps/web/src/app/account/orders/page.tsx",
          );
          const client = readFromRoot(
            "apps/web/src/app/account/_components/account-history-client.tsx",
          );
          const api = readFromRoot("apps/web/src/lib/account-history-api.ts");

          assert.match(booksPage, /AccountHistoryClient resource="books"/);
          assert.match(ordersPage, /AccountHistoryClient resource="orders"/);
          assert.match(api, /MEMBER_SESSION_STORAGE_KEY/);
          assert.match(api, /fetch\(`\$\{resolveApiBaseUrl\(\)\}\$\{path\}`/);
          assert.match(api, /"\/api\/account\/books"/);
          assert.match(api, /"\/api\/account\/orders"/);
          assert.match(client, /fetchAccountBooks\(\)/);
          assert.match(client, /fetchAccountOrders\(\)/);
          assert.match(client, /`id`, `title`, `status`, `updatedAt`/);
          assert.match(
            client,
            /`orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep`/,
          );
          assert.match(client, /formatTimestamp\(item\.updatedAt\)/);
          assert.match(client, /formatTimestamp\(item\.createdAt\)/);
          assert.match(client, /formatTimestamp\(item\.placedAt\)/);
        },
      },
      {
        criterion:
          "member session이 없거나 `401`이 반환되면 stale token을 정리하고 두 화면 모두 `/account/login`으로 리다이렉트된다.",
        verify() {
          const client = readFromRoot(
            "apps/web/src/app/account/_components/account-history-client.tsx",
          );
          const api = readFromRoot("apps/web/src/lib/account-history-api.ts");

          assert.match(api, /clearMemberSessionToken\(\)/);
          assert.match(
            api,
            /window\.localStorage\.removeItem\(MEMBER_SESSION_STORAGE_KEY\)/,
          );
          assert.match(api, /if \(response\.status === 401\)/);
          assert.match(client, /isUnauthorizedHistoryError/);
          assert.match(client, /router\.replace\("\/account\/login"\)/);
          assert.match(client, /setLoadState\("redirecting"\)/);
        },
      },
      {
        criterion:
          "loading, error, empty 중 현재 상태를 설명하는 UI가 최소 한 번씩 존재한다.",
        verify() {
          const client = readFromRoot(
            "apps/web/src/app/account/_components/account-history-client.tsx",
          );

          assert.match(
            client,
            /type LoadState = "loading" \| "ready" \| "empty" \| "error" \| "redirecting"/,
          );
          assert.match(client, /loadState === "loading"/);
          assert.match(client, /loadState === "empty"/);
          assert.match(client, /loadState === "error"/);
          assert.match(client, /이력을 불러오는 중입니다/);
          assert.match(client, /아직 저장된 .* 이력이 없습니다/);
          assert.match(client, /이력을 불러오지 못했습니다/);
        },
      },
    ],
  },
  "APP-006C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`/orders/lookup` 화면에 `orderNumber`, `lookupCode` 입력과 조회 제출 액션이 존재한다.",
        verify() {
          const page = readFromRoot("apps/web/src/app/orders/lookup/page.tsx");
          const client = readFromRoot(
            "apps/web/src/app/orders/lookup/_components/orders-lookup-client.tsx",
          );
          const uiBlocks = readFromRoot(
            "packages/ui/src/components/blocks/index.tsx",
          );

          assert.match(page, /OrdersLookupClient/);
          assert.match(client, /orderNumberValue/);
          assert.match(client, /lookupCodeValue/);
          assert.match(client, /onSubmit={handleSubmit}/);
          assert.match(uiBlocks, /orderNumberValue\?: string/);
          assert.match(uiBlocks, /lookupCodeValue\?: string/);
        },
      },
      {
        criterion:
          "public route에서 member session 없이 `POST /api/orders/lookup`을 호출하고, 조회 실패 시 내부 상세 없이 단일 실패 메시지를 표시한다.",
        verify() {
          const client = readFromRoot(
            "apps/web/src/app/orders/lookup/_components/orders-lookup-client.tsx",
          );
          const api = readFromRoot("apps/web/src/lib/order-lookup-api.ts");

          assert.match(
            api,
            /fetch\(`\$\{resolveApiBaseUrl\(\)\}\/api\/orders\/lookup`/,
          );
          assert.match(api, /method: "POST"/);
          assert.doesNotMatch(api, /x-session-token/);
          assert.match(
            api,
            /주문 정보를 찾을 수 없습니다\. 주문번호 또는 주문 UID와 조회코드를 다시 확인해 주세요\./,
          );
          assert.match(client, /role="alert"/);
        },
      },
      {
        criterion:
          "조회 성공 시 `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep`를 표시하고 submitting/loading 상태를 구분한다.",
        verify() {
          const client = readFromRoot(
            "apps/web/src/app/orders/lookup/_components/orders-lookup-client.tsx",
          );
          const api = readFromRoot("apps/web/src/lib/order-lookup-api.ts");

          assert.match(api, /export type GuestOrderLookupItem/);
          assert.match(client, /const \[isSubmitting, setIsSubmitting\]/);
          assert.match(client, /주문 정보를 불러오는 중입니다/);
          assert.match(client, /order\.orderNumber/);
          assert.match(client, /order\.title/);
          assert.match(client, /order\.status/);
          assert.match(client, /order\.createdAt/);
          assert.match(client, /order\.placedAt/);
          assert.match(client, /order\.nextStep/);
        },
      },
    ],
  },
  "APP-007": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`BookPrintClient` 공통 계약과 mode selection helper가 explicit ordering path 전체에서 공유된다.",
        verify() {
          const types = readFromRoot(
            "apps/api/src/bookprint/bookprint.types.ts",
          );
          const runtime = readFromRoot(
            "apps/api/src/bookprint/bookprint-runtime.service.ts",
          );
          const fixtures = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );
          const orderingActions = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.service.ts",
          );
          const task007aDoc = readFromRoot("docs/tasks/APP-007A.md");

          assert.match(types, /export interface BookPrintClient/);
          assert.match(runtime, /resolveMode\(\): BookPrintMode/);
          assert.match(runtime, /getClient\(/);
          assert.match(fixtures, /bookPrintRuntimeService\.resolveMode\(\)/);
          assert.match(
            orderingActions,
            /bookPrintRuntimeService\.resolveMode\(\)/,
          );
          assert.match(orderingActions, /bookPrintRuntimeService\.getClient\(/);
          assert.match(task007aDoc, /Status: done/);
        },
      },
      {
        criterion:
          "`createBook`, `finalizeBook`, `createEstimate`, `createOrder`는 명시적 action surface에서만 실행된다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.service.ts",
          );
          const customerController = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const customerService = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const task007bDoc = readFromRoot("docs/tasks/APP-007B.md");

          assert.match(controller, /@Controller\('order-actions'\)/);
          assert.match(controller, /@Post\('books'\)/);
          assert.match(controller, /@Post\('books\/finalize'\)/);
          assert.match(controller, /@Post\('estimates'\)/);
          assert.match(controller, /@Post\('orders'\)/);
          assert.match(service, /await client\.createBook\(input\)/);
          assert.match(service, /await client\.finalizeBook\(input\)/);
          assert.match(service, /await client\.createEstimate\(input\)/);
          assert.match(service, /await client\.createOrder\(input\)/);
          assert.doesNotMatch(customerController, /order-actions/);
          assert.doesNotMatch(
            customerService,
            /createBook|finalizeBook|createEstimate|createOrder/,
          );
          assert.match(task007bDoc, /Status: done/);
        },
      },
      {
        criterion:
          "회원/비회원 공용 주문 확인 응답은 shared order summary contract와 성공/실패 경계를 유지한다.",
        verify() {
          const summary = readFromRoot(
            "apps/api/src/customer/customer-order-summary.ts",
          );
          const projection = readFromRoot(
            "apps/api/src/customer/customer-order-projection.service.ts",
          );
          const customerService = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const customerServiceSpec = readFromRoot(
            "apps/api/src/customer/customer-access.service.spec.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );
          const task007cDoc = readFromRoot("docs/tasks/APP-007C.md");

          assert.match(summary, /export type CustomerOrderSummary/);
          assert.match(summary, /serializeCustomerOrderSummary/);
          assert.match(projection, /recordOrder/);
          assert.match(projection, /claimGuestOrders/);
          assert.match(customerService, /serializeCustomerOrderSummary/);
          assert.match(customerService, /customerOrderProjectionService/);
          assert.match(customerServiceSpec, /same order summary fields/);
          assert.match(customerE2e, /\/api\/account\/orders/);
          assert.match(customerE2e, /\/api\/orders\/lookup/);
          assert.match(customerE2e, /statusCode: 404/);
          assert.match(task007cDoc, /Status: done/);
        },
      },
      {
        criterion:
          "demo 모드에서 `preflight -> createEstimate -> createOrder -> member/guest retrieval` 흐름이 샘플 응답으로 이어진다.",
        verify() {
          const preflightPage = readFromRoot(
            "apps/web/src/app/order/preflight/page.tsx",
          );
          const orderingActionsE2e = readFromRoot(
            "apps/api/test/ordering-actions.e2e-spec.ts",
          );
          const runtimeSpec = readFromRoot(
            "apps/api/src/bookprint/bookprint-runtime.service.spec.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(preflightPage, /explicit action before live ordering/);
          assert.match(
            preflightPage,
            /guest lookup 또는 member history로 다시 확인합니다/,
          );
          assert.match(orderingActionsE2e, /\/api\/order-actions\/estimates/);
          assert.match(orderingActionsE2e, /\/api\/order-actions\/orders/);
          assert.match(
            orderingActionsE2e,
            /links guest createOrder output to guest lookup with a deterministic lookup code/,
          );
          assert.match(
            orderingActionsE2e,
            /links member createOrder output to account order history/,
          );
          assert.match(
            runtimeSpec,
            /deterministic demo preflight to createOrder path/,
          );
          assert.match(customerE2e, /supports member login\/session\/history/);
          assert.match(
            customerE2e,
            /supports guest order lookup with order number and lookup code/,
          );
        },
      },
    ],
  },
  "APP-007A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`BookPrintClient` interface와 `DemoBookPrintClient` / `LiveBookPrintClient`는 `CreateBookInput/Result`, `FinalizeBookInput/Result`, `CreateEstimateInput/Result`, `CreateOrderInput/Result`를 공통으로 사용한다.",
        verify() {
          const types = readFromRoot(
            "apps/api/src/bookprint/bookprint.types.ts",
          );
          const demoClient = readFromRoot(
            "apps/api/src/bookprint/demo-bookprint.client.ts",
          );
          const liveClient = readFromRoot(
            "apps/api/src/bookprint/live-bookprint.client.ts",
          );
          const runtimeSpec = readFromRoot(
            "apps/api/src/bookprint/bookprint-runtime.service.spec.ts",
          );

          assert.match(types, /export interface BookPrintClient/);
          assert.match(types, /export type CreateBookInput/);
          assert.match(types, /export type CreateBookResult/);
          assert.match(types, /export type FinalizeBookInput/);
          assert.match(types, /export type FinalizeBookResult/);
          assert.match(types, /export type CreateEstimateInput/);
          assert.match(types, /export type CreateEstimateResult/);
          assert.match(types, /export type CreateOrderInput/);
          assert.match(types, /export type CreateOrderResult/);
          assert.match(
            demoClient,
            /class DemoBookPrintClient implements BookPrintClient/,
          );
          assert.match(
            liveClient,
            /class LiveBookPrintClient implements BookPrintClient/,
          );
          assert.match(
            demoClient,
            /createBook\(input: CreateBookInput\): Promise<CreateBookResult>/,
          );
          assert.match(
            demoClient,
            /finalizeBook\(input: FinalizeBookInput\): Promise<FinalizeBookResult>/,
          );
          assert.match(
            demoClient,
            /createEstimate\(input: CreateEstimateInput\): Promise<CreateEstimateResult>/,
          );
          assert.match(
            demoClient,
            /createOrder\(input: CreateOrderInput\): Promise<CreateOrderResult>/,
          );
          assert.match(liveClient, /async createBook/);
          assert.match(liveClient, /async finalizeBook/);
          assert.match(liveClient, /async createEstimate/);
          assert.match(liveClient, /async createOrder/);
          assert.match(
            runtimeSpec,
            /keeps demo and live clients on the same four-method contract/,
          );
        },
      },
      {
        criterion:
          "adapter 선택 규칙은 `BOOKPRINT_MODE=demo`면 demo, `BOOKPRINT_MODE=auto`면 key 존재 시 live 아니면 demo, `BOOKPRINT_MODE=live`면 key 존재 시 live 아니면 demo로 결정적으로 fallback 하며 demo fixture surface도 같은 resolveMode helper를 사용한다.",
        verify() {
          const runtime = readFromRoot(
            "apps/api/src/bookprint/bookprint-runtime.service.ts",
          );
          const runtimeSpec = readFromRoot(
            "apps/api/src/bookprint/bookprint-runtime.service.spec.ts",
          );
          const fixtures = readFromRoot(
            "apps/api/src/demo-fixtures/demo-fixtures.service.ts",
          );

          assert.match(runtime, /process\.env\.BOOKPRINT_MODE/);
          assert.match(runtime, /if \(configured === 'demo'\)/);
          assert.match(runtime, /if \(configured === 'live'\)/);
          assert.match(
            runtime,
            /process\.env\.BOOKPRINT_API_KEY \? 'live' : 'demo'/,
          );
          assert.match(runtimeSpec, /BOOKPRINT_MODE=live and a key exists/);
          assert.match(runtimeSpec, /BOOKPRINT_MODE=live without a key/);
          assert.match(runtimeSpec, /BOOKPRINT_MODE=demo/);
          assert.match(runtimeSpec, /auto mode when a key exists/);
          assert.match(runtimeSpec, /auto mode without a key/);
          assert.match(fixtures, /bookPrintRuntimeService\.resolveMode\(\)/);
          assert.match(
            runtimeSpec,
            /shared runtime resolver for fixture bookprint mode/,
          );
        },
      },
      {
        criterion:
          "demo adapter 응답만으로 `createBook -> finalizeBook -> createEstimate -> createOrder` 테스트가 가능하다.",
        verify() {
          const demoClient = readFromRoot(
            "apps/api/src/bookprint/demo-bookprint.client.ts",
          );
          const runtimeSpec = readFromRoot(
            "apps/api/src/bookprint/bookprint-runtime.service.spec.ts",
          );

          assert.match(demoClient, /estimateId: `demo-estimate-/);
          assert.match(demoClient, /orderNumber: `DEMO-/);
          assert.match(
            runtimeSpec,
            /supports a deterministic demo preflight to createOrder path/,
          );
          assert.match(runtimeSpec, /createBook/);
          assert.match(runtimeSpec, /finalizeBook/);
          assert.match(runtimeSpec, /createEstimate/);
          assert.match(runtimeSpec, /createOrder/);
        },
      },
    ],
  },
  "APP-007B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`createBook`, `finalizeBook`, `createEstimate`, `createOrder`는 각각 개별 action surface에서만 호출되고, read-only/customer endpoint는 `BookPrintClient`를 직접 호출하지 않는다.",
        verify() {
          const controller = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.controller.ts",
          );
          const service = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.service.ts",
          );
          const customerController = readFromRoot(
            "apps/api/src/customer/customer.controller.ts",
          );
          const customerService = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const e2e = readFromRoot(
            "apps/api/test/ordering-actions.e2e-spec.ts",
          );

          assert.match(controller, /@Controller\('order-actions'\)/);
          assert.match(controller, /@Post\('books'\)/);
          assert.match(controller, /@Post\('books\/finalize'\)/);
          assert.match(controller, /@Post\('estimates'\)/);
          assert.match(controller, /@Post\('orders'\)/);
          assert.match(service, /await client\.createBook\(input\)/);
          assert.match(service, /await client\.finalizeBook\(input\)/);
          assert.match(service, /await client\.createEstimate\(input\)/);
          assert.match(service, /await client\.createOrder\(input\)/);
          assert.doesNotMatch(
            customerController,
            /BookPrintClient|BookPrintRuntimeService/,
          );
          assert.doesNotMatch(
            customerService,
            /BookPrintClient|BookPrintRuntimeService/,
          );
          assert.match(
            e2e,
            /read-only customer endpoints independent from BookPrint action clients/,
          );
          assert.match(e2e, /\/api\/account\/orders/);
          assert.match(e2e, /\/api\/orders\/lookup/);
        },
      },
      {
        criterion:
          "각 ordering action은 request/response contract가 독립적으로 테스트 가능하며 `create/finalize` 와 `estimate/order`가 명시적으로 구분된다.",
        verify() {
          const types = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.types.ts",
          );
          const serviceSpec = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.service.spec.ts",
          );
          const e2e = readFromRoot(
            "apps/api/test/ordering-actions.e2e-spec.ts",
          );

          assert.match(types, /export type CreateBookActionResponse/);
          assert.match(types, /book: CreateBookResult/);
          assert.match(types, /export type FinalizeBookActionResponse/);
          assert.match(types, /finalizedBook: FinalizeBookResult/);
          assert.match(types, /export type CreateEstimateActionResponse/);
          assert.match(types, /estimate: CreateEstimateResult/);
          assert.match(types, /export type CreateOrderActionResponse/);
          assert.match(types, /order: CreateOrderResult/);
          assert.match(serviceSpec, /create and finalize actions/);
          assert.match(serviceSpec, /estimate and order actions/);
          assert.match(
            e2e,
            /exposes explicit create and finalize action surfaces/,
          );
          assert.match(e2e, /keeps estimate and order contracts distinct/);
        },
      },
      {
        criterion:
          "demo/live adapter 모두 같은 ordering action service를 통해 호출된다.",
        verify() {
          const service = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.service.ts",
          );
          const serviceSpec = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.service.spec.ts",
          );
          const moduleSource = readFromRoot("apps/api/src/app.module.ts");

          assert.match(service, /export class OrderingActionsService/);
          assert.match(service, /bookPrintRuntimeService\.resolveMode\(\)/);
          assert.match(service, /bookPrintRuntimeService\.getClient\(/);
          assert.match(serviceSpec, /resolved demo adapter/);
          assert.match(
            serviceSpec,
            /resolved live adapter using the same service/,
          );
          assert.match(moduleSource, /OrderingActionsService/);
          assert.match(moduleSource, /OrderingActionsController/);
        },
      },
    ],
  },
  "APP-007C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`GET /api/account/orders` success 응답 각 item은 `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep`를 반환하고, member session이 없으면 기존 unauthorized contract를 유지한다.",
        verify() {
          const customerService = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(customerService, /async getOrders/);
          assert.match(customerService, /serializeCustomerOrderSummary/);
          assert.match(
            customerE2e,
            /Object\.keys\(firstOrder \?\? \{\}\)\.sort\(\)/,
          );
          assert.match(customerE2e, /\/api\/account\/orders/);
          assert.match(
            customerE2e,
            /returns 401 for account session lookup without a member session/,
          );
        },
      },
      {
        criterion:
          "`POST /api/orders/lookup`은 `{ orderNumber, lookupCode }`를 입력으로 받아 같은 6개 필드를 반환하며, invalid lookup은 내부 상세 없이 고객용 failure contract만 노출한다.",
        verify() {
          const customerService = readFromRoot(
            "apps/api/src/customer/customer-access.service.ts",
          );
          const customerE2e = readFromRoot(
            "apps/api/test/customer.e2e-spec.ts",
          );

          assert.match(customerService, /lookupGuestOrder/);
          assert.match(
            customerService,
            /serializeCustomerOrderSummary\(order\)/,
          );
          assert.match(
            customerE2e,
            /supports guest order lookup with order number and lookup code/,
          );
          assert.match(customerE2e, /statusCode: 404/);
          assert.match(customerE2e, /message: 'order not found'/);
          assert.match(customerE2e, /'lookupCodeHash' in body\.order/);
        },
      },
      {
        criterion:
          "member history와 guest lookup은 shared order summary serializer/read model을 사용하고, `lookupCodeHash`, raw source, 내부 runtime 상태는 어떤 고객 응답에도 포함되지 않는다.",
        verify() {
          const summary = readFromRoot(
            "apps/api/src/customer/customer-order-summary.ts",
          );
          const customerServiceSpec = readFromRoot(
            "apps/api/src/customer/customer-access.service.spec.ts",
          );

          assert.match(summary, /export type CustomerOrderSummary/);
          assert.match(
            summary,
            /export function serializeCustomerOrderSummary/,
          );
          assert.match(customerServiceSpec, /same order summary fields/);
          assert.match(
            customerServiceSpec,
            /lookupCodeHash' in guestLookup\.order/,
          );
        },
      },
    ],
  },
  "APP-008": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "Playwright smoke가 `/` -> `/demo/txt-only` -> `/demo/txt-photo` -> `/drafts/guest-draft-001` 흐름을 실제 브라우저에서 덮는다.",
        verify() {
          const integratedSmokeSpec = readFromRoot(
            "tests/playwright/integrated-smoke.spec.ts",
          );
          const landingIndex = integratedSmokeSpec.indexOf('page.goto("/")');
          const txtOnlyIndex = integratedSmokeSpec.indexOf(
            'page.goto("/demo/txt-only")',
          );
          const txtPhotoIndex = integratedSmokeSpec.indexOf(
            'page.goto("/demo/txt-photo")',
          );
          const uploadIndex = integratedSmokeSpec.indexOf(
            'page.goto("/upload")',
          );

          assert.ok(landingIndex >= 0, "integrated smoke must open `/`");
          assert.ok(
            txtOnlyIndex >= 0,
            "integrated smoke must open `/demo/txt-only`",
          );
          assert.ok(
            txtPhotoIndex >= 0,
            "integrated smoke must open `/demo/txt-photo`",
          );
          assert.ok(uploadIndex >= 0, "integrated smoke must open `/upload`");
          assert.ok(
            landingIndex < txtOnlyIndex &&
              txtOnlyIndex < txtPhotoIndex &&
              txtPhotoIndex < uploadIndex,
            "integrated smoke must cover the public guest path in order",
          );
          assert.match(
            integratedSmokeSpec,
            /toHaveURL\(\/\\\/drafts\\\/guest-draft-001\$\/\)/,
          );
          assertCurrentVerification("playwright", "pnpm test:playwright");
        },
      },
      {
        criterion:
          "smoke가 `guest-draft-001`에서 허용된 편집 필드 수정과 `preserveUserEdits: true` 재생성 결과를 함께 검증한다.",
        verify() {
          const integratedSmokeSpec = readFromRoot(
            "tests/playwright/integrated-smoke.spec.ts",
          );

          assert.match(integratedSmokeSpec, /titleInput\.fill\(editedTitle\)/);
          assert.match(integratedSmokeSpec, /preserveUserEdits: true/);
          assert.match(integratedSmokeSpec, /Last regeneration/);
          assert.match(
            integratedSmokeSpec,
            /pageTypeChapterHighlight\)\.toBeChecked\(\)/,
          );
        },
      },
      {
        criterion:
          "smoke가 `/account/login` 로그인, `/account/books`, `/account/orders`, `/orders/lookup`까지 이어지는 member/guest revisit 흐름을 한 세트로 덮는다.",
        verify() {
          const integratedSmokeSpec = readFromRoot(
            "tests/playwright/integrated-smoke.spec.ts",
          );

          assert.match(integratedSmokeSpec, /member@example.com/);
          assert.match(integratedSmokeSpec, /pass1234/);
          assert.match(integratedSmokeSpec, /book-demo-001/);
          assert.match(integratedSmokeSpec, /MEM-ORDER-001/);
          assert.match(integratedSmokeSpec, /GUEST-LEGACY-001/);
          assert.match(integratedSmokeSpec, /LOOKUP-123456/);
          assert.match(integratedSmokeSpec, /nextStep/);
        },
      },
    ],
  },
  "APP-008A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "Playwright가 `/`, `/demo/txt-only`, `/demo/txt-photo`를 순서대로 열 수 있다.",
        verify() {
          const publicSmokeSpec = readFromRoot(
            "tests/playwright/public-smoke.spec.ts",
          );
          const landingIndex = publicSmokeSpec.indexOf('page.goto("/")');
          const txtOnlyIndex = publicSmokeSpec.indexOf(
            'page.goto("/demo/txt-only")',
          );
          const txtPhotoIndex = publicSmokeSpec.indexOf(
            'page.goto("/demo/txt-photo")',
          );

          assert.ok(landingIndex >= 0, "public smoke must open `/`");
          assert.ok(
            txtOnlyIndex >= 0,
            "public smoke must open `/demo/txt-only`",
          );
          assert.ok(
            txtPhotoIndex >= 0,
            "public smoke must open `/demo/txt-photo`",
          );
          assert.ok(
            landingIndex < txtOnlyIndex && txtOnlyIndex < txtPhotoIndex,
            "public smoke must visit `/`, `/demo/txt-only`, `/demo/txt-photo` in order",
          );
          assertCurrentVerification("playwright", "pnpm test:playwright");
        },
      },
      {
        criterion:
          "`/`와 두 demo route 모두에서 `AI effective`, `BookPrint effective` 텍스트가 렌더링된다.",
        verify() {
          const publicSmokeSpec = readFromRoot(
            "tests/playwright/public-smoke.spec.ts",
          );

          assert.match(publicSmokeSpec, /AI effective/);
          assert.match(publicSmokeSpec, /BookPrint effective/);
          assert.match(publicSmokeSpec, /expectEffectiveModeSurface/);
          assert.equal(
            publicSmokeSpec.match(/await expectEffectiveModeSurface\(page\);/g)
              ?.length ?? 0,
            3,
            "public smoke must assert effective mode labels on `/` and both demo routes",
          );
        },
      },
      {
        criterion:
          "공개 경로에서 `/upload`의 `초안 생성 시작` CTA 또는 같은 수준의 draft 진입 CTA를 따라 `/drafts/guest-draft-001`까지 이동할 수 있다.",
        verify() {
          const publicSmokeSpec = readFromRoot(
            "tests/playwright/public-smoke.spec.ts",
          );

          assert.match(publicSmokeSpec, /page\.goto\("\/upload"\)/);
          assert.match(
            publicSmokeSpec,
            /getByRole\("link", \{ name: "초안 생성 시작" \}\)/,
          );
          assert.match(publicSmokeSpec, /await startDraftLink\.click\(\);/);
          assert.match(
            publicSmokeSpec,
            /toHaveURL\(\/\\\/drafts\\\/guest-draft-001\$\/\)/,
          );
          assert.match(publicSmokeSpec, /getByLabel\("초안 제목"\)/);
          assert.match(
            publicSmokeSpec,
            /toHaveValue\("게스트 브라우저 초안"\)/,
          );
        },
      },
    ],
  },
  "APP-008B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "smoke가 `/drafts/guest-draft-001`에서 허용된 편집 필드 중 최소 1개(예: title)를 실제로 수정한다.",
        verify() {
          const draftSmokeSpec = readFromRoot(
            "tests/playwright/draft-smoke.spec.ts",
          );

          assert.match(
            draftSmokeSpec,
            /page\.goto\("\/drafts\/guest-draft-001"\)/,
          );
          assert.match(draftSmokeSpec, /getByLabel\("초안 제목"\)/);
          assert.match(draftSmokeSpec, /titleInput\.fill\(editedTitle\)/);
          assert.match(draftSmokeSpec, /3 \/ 5 fields edited/);
          assertCurrentVerification("playwright", "pnpm test:playwright");
        },
      },
      {
        criterion:
          "smoke가 `재생성` 액션과 `preserveUserEdits: true` 계약, `Last regeneration` 요약을 확인한다.",
        verify() {
          const draftSmokeSpec = readFromRoot(
            "tests/playwright/draft-smoke.spec.ts",
          );

          assert.match(
            draftSmokeSpec,
            /getByRole\("button", \{ name: "재생성" \}\)\.click\(\)/,
          );
          assert.match(draftSmokeSpec, /preserveUserEdits: true/);
          assert.match(draftSmokeSpec, /getByText\("Last regeneration"\)/);
          assert.match(draftSmokeSpec, /보호된 필드: title, summary, hidden/);
          assert.match(draftSmokeSpec, /새 제안 적용: heroPhoto, pageType/);
        },
      },
      {
        criterion:
          "직접 수정한 필드가 재생성 후에도 유지되고, 직접 수정하지 않은 필드 중 최소 1개가 새 제안으로 바뀌는지를 브라우저 경로로 검증한다.",
        verify() {
          const draftSmokeSpec = readFromRoot(
            "tests/playwright/draft-smoke.spec.ts",
          );

          assert.match(
            draftSmokeSpec,
            /expect\(titleInput\)\.toHaveValue\(editedTitle\)/,
          );
          assert.match(
            draftSmokeSpec,
            /expect\(pageTypePhotoEssay\)\.not\.toBeChecked\(\)/,
          );
          assert.match(
            draftSmokeSpec,
            /expect\(pageTypeChapterHighlight\)\.toBeChecked\(\)/,
          );
        },
      },
    ],
  },
  "APP-008C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "smoke가 `/account/login`에서 `member@example.com` / `pass1234`로 로그인하고 `/account/books`로 이동한다.",
        verify() {
          const historyLookupSmokeSpec = readFromRoot(
            "tests/playwright/history-lookup-smoke.spec.ts",
          );

          assert.match(
            historyLookupSmokeSpec,
            /page\.goto\("\/account\/login"\)/,
          );
          assert.match(
            historyLookupSmokeSpec,
            /getByLabel\("이메일 주소"\)\.fill\("member@example.com"\)/,
          );
          assert.match(
            historyLookupSmokeSpec,
            /getByLabel\("비밀번호"\)\.fill\("pass1234"\)/,
          );
          assert.match(
            historyLookupSmokeSpec,
            /toHaveURL\(\/\\\/account\\\/books\$\/\)/,
          );
          assertCurrentVerification("playwright", "pnpm test:playwright");
        },
      },
      {
        criterion:
          "smoke가 `/account/books`, `/account/orders`에서 member history 항목과 member session 안내 문구를 확인한다.",
        verify() {
          const historyLookupSmokeSpec = readFromRoot(
            "tests/playwright/history-lookup-smoke.spec.ts",
          );

          assert.match(historyLookupSmokeSpec, /book-demo-001/);
          assert.match(historyLookupSmokeSpec, /MEM-ORDER-001/);
          assert.match(
            historyLookupSmokeSpec,
            /member session으로 `\/api\/account\/books` 응답을 다시 렌더링했습니다\./,
          );
          assert.match(
            historyLookupSmokeSpec,
            /member session으로 `\/api\/account\/orders` 응답을 다시 렌더링했습니다\./,
          );
        },
      },
      {
        criterion:
          "smoke가 `/orders/lookup`에서 `GUEST-LEGACY-001` / `LOOKUP-123456` 조합으로 guest order summary 6개 필드를 확인한다.",
        verify() {
          const historyLookupSmokeSpec = readFromRoot(
            "tests/playwright/history-lookup-smoke.spec.ts",
          );

          assert.match(
            historyLookupSmokeSpec,
            /page\.goto\("\/orders\/lookup"\)/,
          );
          assert.match(historyLookupSmokeSpec, /GUEST-LEGACY-001/);
          assert.match(historyLookupSmokeSpec, /LOOKUP-123456/);
          assert.match(historyLookupSmokeSpec, /orderNumber/);
          assert.match(historyLookupSmokeSpec, /title/);
          assert.match(historyLookupSmokeSpec, /status/);
          assert.match(historyLookupSmokeSpec, /createdAt/);
          assert.match(historyLookupSmokeSpec, /placedAt/);
          assert.match(historyLookupSmokeSpec, /nextStep/);
        },
      },
    ],
  },
  "APP-009": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`README.md`에 setup, public/demo route, guest/member 접근 모델, 관련 API surface, AI/Book Print mode 설명이 있다.",
        verify() {
          const readme = readFromRoot("README.md");

          for (const pattern of [
            /pnpm bootstrap:agent/,
            /\/demo\/txt-only/,
            /\/demo\/txt-photo/,
            /\/api\/health/,
            /\/api\/account\/login/,
            /\/api\/orders\/lookup/,
            /Guest:/,
            /Member:/,
            /AI mode는 `auto`일 때/,
            /Book Print mode는 `auto`일 때/,
          ]) {
            assert.match(readme, pattern);
          }
        },
      },
      {
        criterion:
          "demo script 문서가 `public demo -> draft review/regenerate -> order preflight -> member login -> member books/orders -> guest order lookup` 순서와 샘플 자격 정보를 포함한다.",
        verify() {
          const demoScript = readFromRoot("docs/evaluator-demo-script.md");

          for (const pattern of [
            /public demo/,
            /draft review\/regenerate/,
            /order preflight/,
            /member login/,
            /member books\/orders/,
            /guest order lookup/,
            /GUEST-LEGACY-001/,
            /LOOKUP-123456/,
            /member@example\.com/,
            /pass1234/,
          ]) {
            assert.match(demoScript, pattern);
          }
        },
      },
      {
        criterion:
          "Storybook/ops handoff 문서에 Storybook 실행/검토 경로, 고정 block 목록, guest/member support 범위가 정리된다.",
        verify() {
          const handoff = readFromRoot("docs/storybook-ops-handoff.md");

          for (const pattern of [
            /pnpm --filter web storybook/,
            /demo selector/,
            /upload block/,
            /draft card/,
            /draft page editor/,
            /account history card/,
            /order lookup form/,
            /guest draft 재방문 제한/,
            /guest order lookup 입력값/,
            /member history 범위/,
          ]) {
            assert.match(handoff, pattern);
          }
        },
      },
      {
        criterion:
          "quickstart 안내가 깨끗한 환경에서 실제 명령 순서로 따라갈 수 있다.",
        verify() {
          const readme = readFromRoot("README.md");

          assert.match(readme, /깨끗한 환경 기준 전제/);
          assert.match(readme, /pnpm bootstrap:agent/);
          assert.match(readme, /pnpm dev/);
          assert.match(readme, /pnpm verify/);
          assert.match(readme, /pnpm smoke/);
          assert.match(readme, /pnpm test:playwright/);
        },
      },
    ],
  },
  "APP-009A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "루트 `README.md`에 `pnpm bootstrap:agent`, `pnpm dev`, `pnpm verify`, `pnpm smoke`, `pnpm test:playwright` 실행 명령이 순서대로 정리된다.",
        verify() {
          const readmePath = path.join(rootDir, "README.md");
          const readme = readFromRoot("README.md");
          const commands = [
            "pnpm bootstrap:agent",
            "pnpm dev",
            "pnpm verify",
            "pnpm smoke",
            "pnpm test:playwright",
          ];
          const positions = commands.map((command) => readme.indexOf(command));

          assert.ok(fs.existsSync(readmePath));
          assert.ok(
            positions.every((position) => position >= 0),
            "README.md must contain the quickstart command sequence",
          );
          for (let index = 1; index < positions.length; index += 1) {
            assert.ok(
              positions[index - 1] < positions[index],
              "README.md quickstart commands must appear in execution order",
            );
          }
        },
      },
      {
        criterion:
          "루트 `README.md`에 public route(`/`, `/demo/*`, `/upload`, `/drafts/[id]`, `/order/preflight`, `/orders/lookup`)와 관련 API surface(`/api/health`, `/api/account/*`, `/api/orders/lookup`)가 명시된다.",
        verify() {
          const readme = readFromRoot("README.md");

          for (const route of [
            "/",
            "/demo/txt-only",
            "/demo/txt-photo",
            "/upload",
            "/drafts/[id]",
            "/order/preflight",
            "/orders/lookup",
          ]) {
            assert.match(
              readme,
              new RegExp(route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
            );
          }

          for (const apiPath of [
            "/api/health",
            "/api/account/register",
            "/api/account/login",
            "/api/account/logout",
            "/api/account/session",
            "/api/account/books",
            "/api/account/orders",
            "/api/orders/lookup",
          ]) {
            assert.match(
              readme,
              new RegExp(apiPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
            );
          }
        },
      },
      {
        criterion:
          "루트 `README.md`에 guest 제작/주문과 member 로그인/히스토리 모델이 설명된다.",
        verify() {
          const readme = readFromRoot("README.md");

          assert.match(readme, /Guest:/);
          assert.match(readme, /로그인 없이 제작과 주문을 시작합니다/);
          assert.match(readme, /주문 이후 재방문은 `\/orders\/lookup`/);
          assert.match(readme, /Member:/);
          assert.match(
            readme,
            /이메일\/비밀번호 로그인 후 `\/account\/books`와 `\/account\/orders`/,
          );
        },
      },
      {
        criterion:
          "README quickstart가 깨끗한 환경에서 그대로 따라갈 수 있도록 검증 범위와 전제 조건이 적힌다.",
        verify() {
          const readme = readFromRoot("README.md");

          assert.match(readme, /깨끗한 환경 기준 전제/);
          assert.match(readme, /`node_modules`와 로컬 `\.env`가 없어도 됩니다/);
          assert.match(
            readme,
            /`pnpm bootstrap:agent`가 `\.env\.example`을 바탕으로 `\.env`를 만들고/,
          );
          assert.match(
            readme,
            /`pnpm verify`: lint, unit test, task harness, build, API e2e/,
          );
          assert.match(readme, /`pnpm smoke`: 로컬 dev 서버 응답 확인/);
          assert.match(
            readme,
            /`pnpm test:playwright`: public demo, draft regeneration, member history, guest lookup 브라우저 smoke/,
          );
        },
      },
    ],
  },
  "APP-009B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "demo script 문서가 `public demo -> draft review/regenerate -> order preflight -> member login -> member books/orders -> guest order lookup` 순서를 정확히 포함한다.",
        verify() {
          const demoScriptPath = path.join(
            rootDir,
            "docs",
            "evaluator-demo-script.md",
          );
          const demoScript = readFromRoot("docs/evaluator-demo-script.md");
          const steps = [
            "public demo",
            "draft review/regenerate",
            "order preflight",
            "member login",
            "member books/orders",
            "guest order lookup",
          ].map((label) => demoScript.indexOf(label));

          assert.ok(fs.existsSync(demoScriptPath));
          assert.ok(steps.every((index) => index >= 0));
          for (let index = 1; index < steps.length; index += 1) {
            assert.ok(
              steps[index - 1] < steps[index],
              "demo script steps must appear in the documented order",
            );
          }
        },
      },
      {
        criterion:
          "guest lookup 샘플 값 `GUEST-LEGACY-001`, `LOOKUP-123456`과 member demo 계정 `member@example.com`, `pass1234`가 문서에 적힌다.",
        verify() {
          const demoScript = readFromRoot("docs/evaluator-demo-script.md");

          for (const sample of [
            "GUEST-LEGACY-001",
            "LOOKUP-123456",
            "member@example.com",
            "pass1234",
          ]) {
            assert.match(
              demoScript,
              new RegExp(sample.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
            );
          }
        },
      },
      {
        criterion:
          "AI/Book Print mode의 `auto/live/mock/demo` 의미와 확인 위치(`/`, `/demo/*`의 runtime surface)가 문서에 적힌다.",
        verify() {
          const demoScript = readFromRoot("docs/evaluator-demo-script.md");

          assert.match(demoScript, /AI effective/);
          assert.match(demoScript, /BookPrint effective/);
          assert.match(demoScript, /\/api\/health/);
          assert.match(demoScript, /\/api\/demo\/:fixtureId/);
          assert.match(demoScript, /auto/);
          assert.match(demoScript, /live/);
          assert.match(demoScript, /mock/);
          assert.match(demoScript, /demo/);
        },
      },
    ],
  },
  "APP-009C": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "Storybook 실행 명령(`pnpm --filter web storybook`)과 검토 대상 block 목록은 `demo selector`, `upload block`, `draft card`, `draft page editor`, `account history card`, `order lookup form`으로 고정한다.",
        verify() {
          const handoffPath = path.join(
            rootDir,
            "docs",
            "storybook-ops-handoff.md",
          );
          const handoff = readFromRoot("docs/storybook-ops-handoff.md");

          assert.ok(fs.existsSync(handoffPath));
          assert.match(handoff, /pnpm --filter web storybook/);
          for (const block of [
            "demo selector",
            "upload block",
            "draft card",
            "draft page editor",
            "account history card",
            "order lookup form",
          ]) {
            assert.match(handoff, new RegExp(block));
          }
        },
      },
      {
        criterion:
          "handoff 문서에는 guest draft 재방문 제한, guest order lookup 입력값, member history 범위가 각각 적힌다.",
        verify() {
          const handoff = readFromRoot("docs/storybook-ops-handoff.md");

          assert.match(handoff, /guest draft 재방문 제한/);
          assert.match(handoff, /GUEST-LEGACY-001/);
          assert.match(handoff, /LOOKUP-123456/);
          assert.match(handoff, /member history 범위/);
          assert.match(handoff, /member@example\.com/);
          assert.match(handoff, /pass1234/);
        },
      },
      {
        criterion:
          "최종 문서 세트가 `README.md`, demo script 문서, Storybook/ops handoff 문서의 역할을 구분하고 public route, member route, guest lookup route, Storybook block 범위를 빠짐없이 설명한다.",
        verify() {
          const handoff = readFromRoot("docs/storybook-ops-handoff.md");

          assert.match(handoff, /README\.md/);
          assert.match(handoff, /docs\/evaluator-demo-script\.md/);
          assert.match(handoff, /docs\/storybook-ops-handoff\.md/);
          assert.match(handoff, /public route coverage/);
          assert.match(handoff, /member route coverage/);
          assert.match(handoff, /guest lookup route coverage/);
        },
      },
    ],
  },
  "APP-010A": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "메인 페이지에서 현재 route와 맞지 않는 활성 nav/CTA 의미가 정리된다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");

          assert.match(homePage, /{ label: "홈", href: "\/", active: true }/);
          assert.match(
            homePage,
            /{ label: "공개 데모", href: "\/demo\/txt-only" }/,
          );
          assert.doesNotMatch(homePage, /비회원 주문 조회", active: true/);
          assert.match(
            homePage,
            /action=\{\{ label: "게스트 제작 시작", href: "\/upload" \}\}/,
          );
        },
      },
      {
        criterion:
          "메인 페이지의 secondary CTA/링크 라벨과 실제 목적지가 evaluator 관점에서 오해 없게 맞춰진다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");

          assert.doesNotMatch(homePage, /스토리북 리뷰 경로/);
          assert.match(
            homePage,
            /<TopNavBar[\s\S]*secondaryAction=\{\{ label: "공개 데모 보기", href: "\/demo\/txt-only", variant: "secondary" \}\}[\s\S]*action=\{\{ label: "게스트 제작 시작", href: "\/upload" \}\}/,
          );
          assert.match(
            homePage,
            /<HeroSection[\s\S]*primaryAction=\{\{ label: "공개 데모 보기", href: "\/demo\/txt-only" \}\}[\s\S]*secondaryAction=\{\{ label: "게스트 제작 시작", href: "\/upload", variant: "secondary" \}\}/,
          );
          assert.match(
            homePage,
            /<OrderSummaryPanel[\s\S]*primaryAction=\{\{ label: "공개 데모 보기", href: "\/demo\/txt-only" \}\}[\s\S]*secondaryAction=\{\{ label: "회원 로그인 보기", href: "\/account\/login", variant: "secondary" \}\}/,
          );
        },
      },
      {
        criterion:
          "runtime 상태 영역은 demo 가능 여부와 제한 사항을 실제 동작 기준으로 설명하고, DB 미연결 상태가 있더라도 과도하게 blocker처럼 보이지 않게 정리된다.",
        verify() {
          const homePage = readFromRoot("apps/web/src/app/page.tsx");
          const sharedBlocks = readFromRoot(
            "packages/ui/src/components/blocks/index.tsx",
          );

          assert.match(
            homePage,
            /const hasDemoFixtures = demoOptions\.length > 0/,
          );
          assert.match(homePage, /phaseLabel=\{runtimePhaseLabel\}/);
          assert.match(sharedBlocks, /phaseLabel\?: string/);
          assert.match(sharedBlocks, /callout\?: React\.ReactNode/);
          assert.doesNotMatch(
            homePage,
            /health\.status === "ok"\s*\?\s*"ready"\s*:\s*"blocked"/,
          );
          assert.match(
            homePage,
            /public demo는 fixture 기준으로 먼저 확인할 수 있고, DB 상태에 따라 member history나 persisted order path 범위만 달라집니다\./,
          );
          assert.match(
            homePage,
            /DB 미연결이어도 public demo와 upload shell은 계속 확인할 수 있습니다\./,
          );
          assert.match(
            homePage,
            /DB가 연결되지 않아도 fixture 기반 공개 데모와 화면 점검은 계속 확인할 수 있습니다\./,
          );
          assert.match(homePage, /label: "Persistence"/);
          assert.match(homePage, /callout=\{runtimeCallout\}/);
        },
      },
    ],
  },
  "APP-010B": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`/demo/*`, `/upload`, `/drafts/[id]`, `/order/preflight`에서 단계 제목, CTA, 상태 카피가 guest 제작 흐름과 맞게 정리된다.",
        verify() {
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );
          const uploadPage = readFromRoot("apps/web/src/app/upload/page.tsx");
          const draftDetail = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );
          const orderPreflight = readFromRoot(
            "apps/web/src/app/order/preflight/page.tsx",
          );

          assert.match(demoPage, /title="데모 다음은 게스트 제작 시작입니다"/);
          assert.match(uploadPage, /title="업로드 다음은 초안 검토입니다"/);
          assert.match(draftDetail, /게스트 제작 루프의 초안 검토 단계입니다/);
          assert.match(orderPreflight, /title="주문 직전 확인"/);
          assert.match(
            orderPreflight,
            /이 화면은 explicit live ordering action 직전 설명용 단계입니다\./,
          );
        },
      },
      {
        criterion:
          "public demo와 guest 제작 화면 사이의 이동 링크가 현재 실제 flow 순서와 맞고 오해를 주지 않는다.",
        verify() {
          const demoPage = readFromRoot(
            "apps/web/src/app/demo/[demoId]/page.tsx",
          );
          const uploadPage = readFromRoot("apps/web/src/app/upload/page.tsx");
          const draftShell = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-review-shell.tsx",
          );
          const publicSmoke = readFromRoot(
            "tests/playwright/public-smoke.spec.ts",
          );

          assert.match(
            demoPage,
            /primaryAction=\{\{ label: "게스트 제작 시작", href: "\/upload" \}\}/,
          );
          assert.match(
            uploadPage,
            /primaryAction=\{\{ label: "초안 생성 시작", href: "\/drafts\/guest-draft-001" \}\}/,
          );
          assert.match(
            draftShell,
            /label: active === "list" \? "게스트 제작 시작" : "주문 직전 확인"/,
          );
          assert.match(
            publicSmoke,
            /page\.getByRole\("link", \{ name: "게스트 제작 시작" \}\)\.first\(\)\.click\(\)/,
          );
        },
      },
      {
        criterion:
          "draft review/regenerate와 order preflight 설명이 explicit action 경계와 guest 재방문 제한을 일관되게 전달한다.",
        verify() {
          const draftDetail = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );
          const orderPreflight = readFromRoot(
            "apps/web/src/app/order/preflight/page.tsx",
          );
          const integratedSmoke = readFromRoot(
            "tests/playwright/integrated-smoke.spec.ts",
          );

          assert.match(
            draftDetail,
            /주문 전 재방문도 현재 브라우저 세션 범위로 제한됩니다\./,
          );
          assert.match(draftDetail, /preserveUserEdits: true/);
          assert.match(
            orderPreflight,
            /주문이 실제로 생성된 뒤에만 lookup 경로가 의미를 가집니다\./,
          );
          assert.match(orderPreflight, /비회원 주문 조회 안내 보기/);
          assert.match(
            integratedSmoke,
            /page\.getByRole\("link", \{ name: "주문 직전 확인" \}\)\.first\(\)\.click\(\)/,
          );
          assert.match(integratedSmoke, /비회원 주문 조회 안내 보기/);
        },
      },
    ],
  },
  "APP-012": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`globals.css`의 전역 reset이 Tailwind 및 shared ui utility spacing/margin을 덮어쓰지 않게 정리되고, app runtime은 계속 `@our-conversation-book/ui/tokens.css`를 사용한다.",
        verify() {
          const globals = readFromRoot("apps/web/src/app/globals.css");
          const layout = readFromRoot("apps/web/src/app/layout.tsx");

          assert.match(layout, /@our-conversation-book\/ui\/tokens\.css/);
          assert.doesNotMatch(globals, /\*\s*\{[\s\S]*padding:\s*0/);
          assert.doesNotMatch(globals, /\*\s*\{[\s\S]*margin:\s*0/);
          assert.match(globals, /\*,\s*\*::before,\s*\*::after\s*\{/);
        },
      },
      {
        criterion:
          "Storybook과 web runtime에서 badge/button/input 같은 base primitive가 non-zero spacing을 가진 정상 상태로 돌아오며, unrelated visual rewrite 없이 root-cause fix 범위로 마무리된다.",
        verify() {
          const spacingSpec = readFromRoot(
            "tests/playwright/base-spacing.spec.ts",
          );

          assert.match(
            spacingSpec,
            /base spacing utilities remain active on runtime surfaces/,
          );
          assert.match(
            spacingSpec,
            /getByRole\("link", \{ name: "공개 데모 보기" \}\)/,
          );
          assert.match(spacingSpec, /paddingLeft/);
          assert.match(spacingSpec, /paddingInline/);
          assert.match(spacingSpec, /getByLabel\("주문번호"\)/);
          assert.match(spacingSpec, /not\.toBe\("0px"\)/);
        },
      },
      {
        criterion:
          "task verifier와 검증 기록이 base stylesheet layering 회귀를 다시 막을 수 있게 추가된다.",
        verify() {
          assertCurrentVerification("fast", "pnpm verify:fast");
          assertCurrentVerification("verify", "pnpm verify");
          assert.ok(
            fs.existsSync(
              path.join(rootDir, "tests", "playwright", "base-spacing.spec.ts"),
            ),
          );
        },
      },
    ],
  },
  "APP-013": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "public, account, draft route가 각 성격에 맞는 shared layout을 사용하고 page-level에서 `TopNavBar`를 중복 렌더링하지 않는다.",
        verify() {
          const publicLayout = readFromRoot(
            "apps/web/src/app/(public)/layout.tsx",
          );
          const accountLayout = readFromRoot(
            "apps/web/src/app/account/layout.tsx",
          );
          const draftsLayout = readFromRoot(
            "apps/web/src/app/drafts/layout.tsx",
          );
          const publicPage = readFromRoot("apps/web/src/app/(public)/page.tsx");
          const demoPage = readFromRoot(
            "apps/web/src/app/(public)/demo/[demoId]/page.tsx",
          );
          const uploadPage = readFromRoot(
            "apps/web/src/app/(public)/upload/page.tsx",
          );
          const accountBooks = readFromRoot(
            "apps/web/src/app/account/books/page.tsx",
          );
          const accountLogin = readFromRoot(
            "apps/web/src/app/account/login/page.tsx",
          );
          const accountOrders = readFromRoot(
            "apps/web/src/app/account/orders/page.tsx",
          );
          const draftShell = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-review-shell.tsx",
          );

          assert.match(publicLayout, /PublicLayoutShell/);
          assert.match(accountLayout, /AccountLayoutShell/);
          assert.match(draftsLayout, /DraftLayoutShell/);
          assert.doesNotMatch(publicPage, /TopNavBar/);
          assert.doesNotMatch(demoPage, /TopNavBar/);
          assert.doesNotMatch(uploadPage, /TopNavBar/);
          assert.doesNotMatch(accountBooks, /TopNavBar/);
          assert.doesNotMatch(accountLogin, /TopNavBar/);
          assert.doesNotMatch(accountOrders, /TopNavBar/);
          assert.doesNotMatch(draftShell, /TopNavBar/);
        },
      },
      {
        criterion:
          "공통 footer와 page container가 추가되어 주요 route의 header/footer rhythm이 일관되고, route별 CTA/nav 차이는 선언형 config로만 조정된다.",
        verify() {
          const shell = readFromRoot(
            "apps/web/src/app/_components/app-layout-shell.tsx",
          );
          const footer = readFromRoot(
            "apps/web/src/app/_components/app-footer.tsx",
          );
          const publicShell = readFromRoot(
            "apps/web/src/app/(public)/_components/public-layout-shell.tsx",
          );
          const accountShell = readFromRoot(
            "apps/web/src/app/account/_components/account-layout-shell.tsx",
          );
          const draftShell = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-layout-shell.tsx",
          );

          assert.match(shell, /TopNavBar/);
          assert.match(shell, /AppFooter/);
          assert.match(shell, /max-w-7xl/);
          assert.match(footer, /카카오톡 대화 회고록/);
          assert.match(publicShell, /getPublicConfig/);
          assert.match(accountShell, /getAccountConfig/);
          assert.match(draftShell, /getDraftConfig/);
        },
      },
      {
        criterion:
          "Storybook에 layout/footer preview가 추가되어 실제 route 공통 구조를 검토할 수 있다.",
        verify() {
          const footerStory = readFromRoot(
            "apps/web/src/stories/app-footer.stories.tsx",
          );
          const publicStory = readFromRoot(
            "apps/web/src/stories/public-layout-shell.stories.tsx",
          );
          const accountStory = readFromRoot(
            "apps/web/src/stories/account-layout-shell.stories.tsx",
          );
          const draftStory = readFromRoot(
            "apps/web/src/stories/draft-layout-shell.stories.tsx",
          );
          const layoutSpec = readFromRoot(
            "tests/playwright/layout-shell.spec.ts",
          );

          assert.match(footerStory, /Blocks\/AppFooter/);
          assert.match(publicStory, /Blocks\/PublicLayoutShell/);
          assert.match(accountStory, /Blocks\/AccountLayoutShell/);
          assert.match(draftStory, /Blocks\/DraftLayoutShell/);
          assert.match(
            layoutSpec,
            /shared layout shells render one header and one footer/,
          );
        },
      },
    ],
  },
  "APP-015": {
    status: "implemented",
    criteria: [
      {
        criterion:
          "`BookPrintClient`와 ordering action 계약이 SweetBook 공식 API 기준으로 재정렬되어 `bookSpecUid`, `templateUid`, 표지/사진/콘텐츠 조립 흐름을 표현할 수 있게 된다.",
        verify() {
          const types = readFromRoot(
            "apps/api/src/bookprint/bookprint.types.ts",
          );
          const liveClient = readFromRoot(
            "apps/api/src/bookprint/live-bookprint.client.ts",
          );
          const orderingController = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.controller.ts",
          );
          const orderingTypes = readFromRoot(
            "apps/api/src/ordering-actions/ordering-actions.types.ts",
          );
          const rawReference = readFromRoot(
            "apps/api/src/bookprint/sweetbook-api-reference.types.ts",
          );
          const supportClient = readFromRoot(
            "apps/api/src/bookprint/sweetbook-support.client.ts",
          );

          assert.match(types, /bookSpecUid/);
          assert.match(types, /templateUid/);
          assert.match(types, /upsertCover/);
          assert.match(types, /uploadPhoto/);
          assert.match(types, /appendContent/);
          assert.match(types, /finalizeBook/);
          assert.match(liveClient, /\/books\/\$\{input\.bookUid\}\/cover/);
          assert.match(liveClient, /\/books\/\$\{input\.bookUid\}\/photos/);
          assert.match(liveClient, /\/books\/\$\{input\.bookUid\}\/contents/);
          assert.match(
            liveClient,
            /\/books\/\$\{input\.bookUid\}\/finalization/,
          );
          assert.match(liveClient, /\/orders\/estimate/);
          assert.match(liveClient, /\/orders'/);
          assert.match(orderingController, /@Post\('books\/cover'\)/);
          assert.match(orderingController, /@Post\('books\/photos'\)/);
          assert.match(orderingController, /@Post\('books\/contents'\)/);
          assert.match(orderingTypes, /export type UpsertCoverActionBody/);
          assert.match(orderingTypes, /export type UploadBookPhotoActionBody/);
          assert.match(orderingTypes, /export type AppendContentActionBody/);
          assert.match(rawReference, /SweetBookCreateBookRequest/);
          assert.match(rawReference, /SweetBookWebhookConfigRequest/);
          assert.match(supportClient, /getCreditsBalance/);
          assert.match(supportClient, /upsertWebhookConfig/);
        },
      },
      {
        criterion:
          "샘플책과 관련 설명은 fixture 데모가 아니라 SweetBook 템플릿, 특히 `일기장B` 계열을 기준으로 어떤 결과가 나오는지 보여주는 구조로 정리된다.",
        verify() {
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const uploadPreviewDraft = readFromRoot(
            "apps/web/src/lib/upload-preview-draft.ts",
          );
          const flowStory = readFromRoot(
            "apps/web/src/stories/book-creation-flow.stories.tsx",
          );

          assert.equal(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/lib/sample-books.ts"),
            ),
            false,
          );
          assert.equal(
            fs.existsSync(
              path.join(rootDir, "apps/web/src/app/(public)/samples/page.tsx"),
            ),
            false,
          );
          assert.match(draftApi, /일기장B A4 책 만들기/);
          assert.match(draftApi, /일기장B A5 만들기 완료본/);
          assert.match(draftApi, /PHOTOBOOK_A4_SC/);
          assert.match(draftApi, /PHOTOBOOK_A5_SC/);
          assert.match(draftApi, /coverTemplateUid: "4QNiQs0CmBNZ"/);
          assert.match(draftApi, /coverTemplateUid: "71f3baDvjGkQ"/);
          assert.match(draftApi, /POST \/books\/\{bookUid\}\/cover/);
          assert.match(uploadPreviewDraft, /pagePlan 기준으로 페이지별 내용을 점검/);
          assert.match(uploadPreviewDraft, /coverTemplateUid: "4QNiQs0CmBNZ"/);
          assert.match(uploadPreviewDraft, /dividerTemplateUid: "6Kl8dkYEWUe5"/);
          assert.match(uploadPreviewDraft, /publishTemplateUid: "f9Z3RYjgfGed"/);
          assert.match(uploadPreviewDraft, /cover\/photos\/contents\/finalization/);
          assert.match(flowStory, /SweetBook 조립 흐름으로 넘어갑니다/);
          assert.match(flowStory, /카카오톡 내보내기 파일로 책 만들기를 시작합니다/);
        },
      },
      {
        criterion:
          "책 생성/편집 단계는 자유 편집기가 아니라 SweetBook의 `cover`, `photos`, `contents`, `finalization` 흐름에 맞는 조립형 UX로 재정의된다.",
        verify() {
          const uploadPage = readFromRoot(
            "apps/web/src/app/(public)/upload/_components/upload-page-client.tsx",
          );
          const pageReview = readFromRoot(
            "apps/web/src/app/(public)/page-review/_components/page-review-client.tsx",
          );
          const draftList = readFromRoot("apps/web/src/app/drafts/page.tsx");
          const draftDetail = readFromRoot(
            "apps/web/src/app/drafts/_components/draft-detail-editor-client.tsx",
          );
          const connectionPanel = readFromRoot(
            "apps/web/src/app/drafts/_components/sweetbook-assembly-run-panel.tsx",
          );
          const draftApi = readFromRoot("apps/web/src/lib/draft-review-api.ts");
          const orderPreflight = readFromRoot(
            "apps/web/src/app/(public)/order/preflight/_components/preflight-client.tsx",
          );

          assert.match(uploadPage, /책 만들기를 시작합니다/);
          assert.match(uploadPage, /표지와 안쪽 페이지에 반영할 사진/);
          assert.match(uploadPage, /router\.push\("\/page-review"\)/);
          assert.doesNotMatch(uploadPage, /책 만들기가 바로 시작됩니다/);
          assert.match(pageReview, /AI가 정리한 초안/);
          assert.match(pageReview, /대화책 생성 시작/);
          assert.match(draftList, /책 만들기 상태/);
          assert.match(draftDetail, /SweetBook 책 만들기 기준/);
          assert.match(draftDetail, /cover\/photos\/contents\/finalization 흐름/);
          assert.match(draftDetail, /추천 다시 반영/);
          assert.match(connectionPanel, /책 만들기 연결 확인/);
          assert.match(connectionPanel, /createBook`, `uploadPhoto`, `cover`,/);
          assert.match(draftApi, /preserveAssemblyEdits: true/);
          assert.match(draftApi, /coverTitle/);
          assert.match(draftApi, /dateRange/);
          assert.match(draftApi, /contentTemplate/);
          assert.match(draftApi, /finalization/);
          assert.match(orderPreflight, /주문 내용 확인/);
        },
      },
      {
        criterion:
          "task verifier와 검증 경로가 SweetBook API alignment 회귀를 다시 잡을 수 있게 갱신된다.",
        verify() {
          const verifier = readFromRoot("scripts/task-verifiers.mjs");
          const taskDoc = readFromRoot("docs/tasks/APP-015.md");
          const sourceOfTruth = readFromRoot(
            "docs/sweetbook-source-of-truth.md",
          );
          const supportClientSpec = readFromRoot(
            "apps/api/src/bookprint/sweetbook-support.client.spec.ts",
          );
          const publicSmoke = readFromRoot(
            "tests/playwright/public-smoke.spec.ts",
          );
          const draftSmoke = readFromRoot(
            "tests/playwright/draft-smoke.spec.ts",
          );
          const integratedSmoke = readFromRoot(
            "tests/playwright/integrated-smoke.spec.ts",
          );

          assert.match(verifier, /"APP-015"/);
          assert.match(taskDoc, /docs\/sweetbook-source-of-truth\.md/);
          assert.match(taskDoc, /sweetbook-api-reference\.types\.ts/);
          assert.match(sourceOfTruth, /Doc Drift Watchlist/);
          assert.match(sourceOfTruth, /Decision Rule/);
          assert.match(supportClientSpec, /SweetBookSupportClient/);
          assert.match(publicSmoke, /책 만들기를 시작합니다/);
          assert.match(publicSmoke, /대화책 생성 시작/);
          assert.match(draftSmoke, /추천 다시 반영/);
          assert.match(
            draftSmoke,
            /방금 추천을 다시 반영했습니다\. 직접 고른 항목은 그대로 두고 나머지 추천만 새로 불러왔습니다\./,
          );
          assert.match(
            integratedSmoke,
            /guest book creation, order preflight, and member revisit work end to end/,
          );
          assert.match(integratedSmoke, /주문 전 확인\|주문 내용 확인/);
        },
      },
    ],
  },
};

export function taskIdentifier(task) {
  return task.metadata?.originalId ?? String(task.id);
}

export function getTaskVerifier(task) {
  return taskVerifierCatalog[taskIdentifier(task)] ?? null;
}

export function taskVerifierDefinitionFailures(task) {
  const verifier = getTaskVerifier(task);
  const taskId = taskIdentifier(task);

  if (!verifier) {
    return [`No task verifier is registered for ${taskId}.`];
  }

  if (verifier.status !== "implemented") {
    return [
      verifier.note ??
        `Task verifier for ${taskId} is not implemented yet. Add one before marking the task done.`,
    ];
  }

  const expectedCriteria = task.metadata?.acceptanceCriteria ?? [];
  const actualCriteria =
    verifier.criteria?.map((entry) => entry.criterion) ?? [];

  if (expectedCriteria.length !== actualCriteria.length) {
    return [
      `Task verifier for ${taskId} is out of sync with Task Master acceptance criteria.`,
    ];
  }

  for (let index = 0; index < expectedCriteria.length; index += 1) {
    if (expectedCriteria[index] !== actualCriteria[index]) {
      return [
        `Task verifier for ${taskId} must match Task Master acceptance criteria exactly and in order.`,
      ];
    }
  }

  return [];
}

export function runTaskVerifier(task) {
  const definitionFailures = taskVerifierDefinitionFailures(task);

  if (definitionFailures.length > 0) {
    return {
      ok: false,
      failures: definitionFailures,
      results: [],
    };
  }

  const verifier = getTaskVerifier(task);
  const results = [];
  const failures = [];

  for (const criterion of verifier.criteria ?? []) {
    try {
      criterion.verify();
      results.push({
        criterion: criterion.criterion,
        ok: true,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : `Unknown verification error for ${criterion.criterion}`;
      results.push({
        criterion: criterion.criterion,
        ok: false,
        message,
      });
      failures.push(`${criterion.criterion}: ${message}`);
    }
  }

  return {
    ok: failures.length === 0,
    failures,
    results,
  };
}

export function missingTaskVerifierEntries() {
  const { tasks } = loadTaskContext();

  return tasks
    .map((task) => taskIdentifier(task))
    .filter((taskId) => !taskVerifierCatalog[taskId]);
}
