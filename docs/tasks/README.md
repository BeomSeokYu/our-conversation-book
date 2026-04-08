# Task 작업 문서

이 폴더는 task별 작업 문서를 저장합니다.

## 목적

- task별 결정 사항을 브랜치 밖에서도 읽을 수 있게 남깁니다.
- 검증 명령과 수동 체크를 task 단위로 추적합니다.
- 핸드오프 시 남은 리스크와 후속 작업을 한곳에 모읍니다.

## 파일 규칙

- 파일명: `<TASK_ID>.md`
  - 예: `APP-001.md`, `TM-001.md`
- 위치: `docs/tasks/<TASK_ID>.md`
- 기본 시작: `pnpm task:begin -- <TASK_ID>`
- 브랜치를 이미 맞춘 상태에서 작업 상태까지 시작: `pnpm task:start -- <TASK_ID>`
- 문서만 준비: `pnpm task:init-doc -- <TASK_ID>`

## 필수 섹션

- `## Summary`
- `## Acceptance`
- `## Decisions`
- `## Verification`
- `## Handoff`

## 완료 규칙

- `pnpm task:verify -- <TASK_ID>`와 `pnpm task:done -- <TASK_ID>`는 아래를 확인합니다.
- 문서가 존재해야 합니다.
- 필수 섹션이 모두 있어야 합니다.
- `TODO:`가 남아 있으면 안 됩니다.
- `Acceptance` 체크리스트에 `- [ ]`가 남아 있으면 안 됩니다.

## 템플릿

새 문서를 수동으로 만들 때는 [TEMPLATE.md](/Users/beomseok/dev/GitRepo/our-conversation-book/docs/tasks/TEMPLATE.md)를 기준으로 작성합니다.
