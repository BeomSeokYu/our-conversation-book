# 에이전트 워크플로우

이 저장소는 Codex와 사람이 같은 작업 방식으로 움직일 수 있도록 repo-native 하네스를 사용합니다.

기본 repo-local 계약 문서:

- `AGENTS.md`
- `.agents/roles/*.md`
- `.codex/workflows/*.md`
- `.claude/commands/*.md`

## 목표

- 사람과 에이전트가 같은 준비 경로를 쓰게 만들기
- 코드 수정 전에 다음 작업을 명시적으로 만들기
- hook과 CI가 같은 품질 게이트를 강제하게 만들기
- 브랜치 이름과 검증 흐름을 예측 가능하게 유지하기

## 일일 작업 흐름

1. `pnpm bootstrap:agent`를 실행합니다.
2. `task-master next` 또는 `pnpm task:next`로 다음 작업을 확인합니다.
3. `task-master show <TASK_ID>` 또는 `pnpm task:show -- <TASK_ID>`로 작업 상세를 읽습니다.
4. `pnpm task:begin -- <TASK_ID>`로 권장 브랜치를 만들거나 전환하고, task 상태를 시작하며 `docs/tasks/<TASK_ID>.md`를 준비합니다.
5. `.agents/roles/`에서 맞는 역할 파일을 읽습니다.
6. `.codex/workflows/`에서 맞는 워크플로우를 읽습니다.
7. 구현하면서 task 문서를 함께 갱신합니다.
8. `pnpm verify:fast`를 실행합니다.
9. 푸시 전 `pnpm verify`를 실행합니다.
10. 빠른 로컬 점검은 `pnpm smoke`를 실행합니다.
11. 런타임 또는 Docker 동작이 바뀌었으면 `pnpm smoke:compose`를 실행합니다.
12. `pnpm task:verify -- <TASK_ID>`로 acceptance criteria와 task 문서를 확인합니다.
13. `pnpm task:done -- <TASK_ID>`로 작업을 닫습니다.

브랜치, 상태, 문서를 따로 다뤄야 할 때만 `pnpm task:branch`, `pnpm task:start`, `pnpm task:init-doc`를 보조로 사용합니다.

## 브랜치 전략

- 안정 브랜치: `main`
- 작업 브랜치: `codex/<task-id>-<slug>`
- 브랜치 하나에 작업 하나를 원칙으로 합니다.
- 관련 없는 작업을 쌓기보다 검증된 작업 단위로 새 브랜치를 여는 편이 좋습니다.

## 역할 분리

하나의 task 안에 프론트엔드, 백엔드, fixture, QA 관점이 함께 들어 있을 수 있습니다.

- 메인 에이전트는 현재 task의 acceptance criteria를 기준으로 범위를 정리합니다.
- 필요한 경우 역할 파일을 참고해 탐색/구현 책임을 나눠 진행합니다.
- 어떤 방식으로 나누더라도 최종 검증과 task 상태 갱신은 현재 브랜치에서 수행합니다.
- 역할 분리는 하네스 본체가 아니라 구현 전략입니다.

## 역할 파일

- `.agents/roles/ops-worker.md`
- `.agents/roles/frontend-worker.md`
- `.agents/roles/backend-worker.md`
- `.agents/roles/ai-content-worker.md`
- `.agents/roles/qa-worker.md`
- `.agents/roles/docs-worker.md`

## 기능 워크플로우

- `.codex/workflows/fixtures-and-demo.md`
- `.codex/workflows/parser-and-episodes.md`
- `.codex/workflows/draft-editor.md`
- `.codex/workflows/qa-and-release.md`

## Task 레지스트리

현재 backlog는 `.taskmaster/tasks/tasks.json`에 있습니다.

`.taskmaster/tasks/task_*.md`는 사람이 읽기 좋은 generated view입니다.
실제 수정과 상태 변경의 기준은 항상 `tasks.json`입니다.

작업 중 남기는 문서는 `docs/tasks/<TASK_ID>.md`입니다.
이 문서는 generated view가 아니라 작업 메모, 결정, 검증, 핸드오프를 남기는 하네스 문서입니다.

- `pending`: 아직 시작하지 않음
- `in-progress`: 현재 진행 중
- `blocked`: 의사결정이나 의존성 때문에 막힘
- `done`: 검증까지 끝남

## Hook 과 CI

- `pre-commit`: `pnpm verify:fast`
- `pre-push`: `pnpm verify` + `pnpm smoke:prepush`
- GitHub Actions
  - `verify`
  - `smoke`
  - `playwright`

이것들은 가드레일이지 판단을 대신하지는 않습니다. pre-push는 빠른 `pnpm smoke`를, CI는 Docker 기준 `pnpm smoke:compose`를 자동으로 확인합니다. Playwright는 CI와 수동 로컬 실행(`pnpm test:playwright`) 기준으로 둡니다.

## 실제 강제 수준

하네스 중 강하게 강제되는 부분:

- git hook
- CI verify 게이트
- repo-native 스크립트
- Task Master task 상태

에이전트 런타임이 repo 지침을 자동 로드할 때 더 잘 작동하는 부분:

- `AGENTS.md`
- `.agents/roles/*.md`
- `.codex/workflows/*.md`
- `.claude/commands/*.md`

에이전트 런타임이 repo 파일을 자동으로 읽지 않으면, 첫 프롬프트에서 이 파일들을 명시적으로 읽게 해야 합니다.

## Codex 작업 규칙

- 먼저 문맥을 쌓고, 그다음 수정합니다.
- 즉흥 명령보다 repo-native 스크립트를 우선합니다.
- 기본적으로 hook을 우회하지 않습니다.
- task 상태와 repo 상태를 일치시킵니다.
- task 문서와 실제 구현/검증 상태를 일치시킵니다.
- task를 닫기 전에는 task-specific verifier가 실제 acceptance criteria를 통과하는지 확인합니다.
- 자동화와 repo 상태가 충돌하면, 먼저 repo 상태를 바로잡고 그다음 task 기록을 갱신합니다.
- AI 명령을 쓰기 전에는 `codex login status`로 인증 상태를 확인합니다.

## 첫 커밋 경계

첫 커밋은 아래가 충족된 뒤에 하는 것이 좋습니다.

- 에이전트 환경이 안정적임
- workflow 문서가 존재함
- task registry가 존재함
- hook과 CI가 연결돼 있음
- verify와 필요한 smoke가 통과함

그 뒤부터 실제 기능 개발은 task 브랜치 위에서 진행합니다.
