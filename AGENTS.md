# 에이전트 작업 계약

이 저장소는 에이전트 보조 개발을 전제로 설계되어 있습니다. 이 레포에서 작업하는 에이전트는 코드를 수정하기 전에 이 계약을 따라야 합니다.

## 시작 순서

1. 아직 환경이 준비되지 않았다면 `pnpm bootstrap:agent`를 실행합니다.
2. `task-master next` 또는 `pnpm task:next`로 다음 작업을 확인합니다.
3. `task-master show <id>` 또는 `pnpm task:show -- <TASK_ID>`로 작업 상세를 읽습니다.
4. [docs/agent-workflow.md](docs/agent-workflow.md)를 읽습니다.
5. `pnpm task:begin -- <TASK_ID>`로 권장 브랜치를 만들거나 전환하고, 작업 상태와 작업 문서를 함께 준비합니다.
6. `.agents/roles/`에서 현재 작업에 맞는 역할 파일을 선택합니다.
7. `.codex/workflows/`에서 해당 기능 워크플로우를 따릅니다.
8. 에이전트 런타임이 Claude 계열 설정을 지원하면 `.claude/` 레이어도 함께 읽습니다.

## 반드시 지킬 규칙

- 브랜치는 `codex/<task-id>-<slug>` 형식을 사용합니다.
- 작업 레지스트리에 별도 지시가 없는 한 브랜치 하나에 작업 하나만 담습니다.
- 로컬 핸드오프 전에는 `pnpm verify:fast`를 실행합니다.
- 푸시 전에는 `pnpm verify`를 실행합니다.
- 빠른 런타임 점검은 `pnpm smoke`를 사용합니다.
- 런타임, Docker, 환경 연결이 바뀌면 `pnpm smoke:compose`를 실행합니다.
- task 완료 전에는 `pnpm task:verify -- <task-id>`로 acceptance criteria 검증을 통과시킵니다.
- task별 작업 문서는 `docs/tasks/<TASK_ID>.md`에 남기고 완료 전 TODO와 미체크 항목을 없앱니다.
- 작업 시작과 종료 시 작업 상태를 갱신합니다.
- 즉흥적인 일회성 명령보다 repo-native 스크립트를 우선합니다.

## 역할 매핑

- `ops` 작업: `.agents/roles/ops-worker.md`
- `product` 작업: `.agents/roles/ai-content-worker.md`
  UI 진입점이 바뀌면 `.agents/roles/frontend-worker.md`도 함께 사용
- `backend` 작업: `.agents/roles/backend-worker.md`
- `frontend` 작업: `.agents/roles/frontend-worker.md`
- `qa` 작업: `.agents/roles/qa-worker.md`
- `docs` 작업: `.agents/roles/docs-worker.md`

## 워크플로우 매핑

- 데모와 fixture: `.codex/workflows/fixtures-and-demo.md`
- 파서와 episode 로직: `.codex/workflows/parser-and-episodes.md`
- 초안 편집 UI: `.codex/workflows/draft-editor.md`
- QA와 릴리스 점검: `.codex/workflows/qa-and-release.md`
- Claude 계열 반복 명령: `.claude/commands/*.md`

## 작업의 단일 진실 소스

- 기본 task 저장소: `.taskmaster/tasks/tasks.json`
- 생성된 task 뷰: `.taskmaster/tasks/task_*.md`
  generated view이며 source of truth는 아닙니다.
- task 작업 문서: `docs/tasks/<TASK_ID>.md`
  작업 진행 메모와 검증 기록을 남기는 하네스 문서입니다.
- helper 레이어: `pnpm task:*` 명령은 `APP-001` 같은 legacy ID를 Task Master 숫자 ID에 매핑합니다.

## 인증 전제

- `Task Master AI`는 현재 `codex-cli` 기준으로 설정돼 있습니다.
- AI 명령을 쓰기 전에는 `codex login status`로 인증 상태를 확인하세요.
- API 키는 대체 경로일 뿐, 기본 경로는 `codex login`입니다.

## 중요한 한계

이 계약은 일관성을 높여주지만, 외부 에이전트 런타임이 자동으로 모두 강제하는 것은 아닙니다.
`AGENTS.md` 같은 repo-local 지침을 자동 로드하는 에이전트는 훨씬 안정적으로 이 규칙을 따릅니다.
에이전트 런타임이 repo 지침을 자동 로드하지 않는다면, 첫 프롬프트에서 이 파일과 `docs/agent-workflow.md`를 명시적으로 읽게 해야 합니다.
