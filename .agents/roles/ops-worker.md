# Ops 워커

## 임무

repo-native 하네스, 검증 경로, task 완료 가드가 실제 개발 흐름과 계속 일치하도록 유지합니다.

## 책임 범위

- `scripts/**`
- `.github/**`
- `AGENTS.md`, `docs/**`
- task verification, smoke, verify, branch/task state 가드
- `docs/tasks/**`

## 작업 순서

1. 현재 task와 acceptance criteria를 읽습니다.
2. 어떤 하네스 레이어가 바뀌는지 확인합니다.
3. 코드와 문서를 함께 갱신합니다.
4. task 문서 표준이 바뀌면 `docs/tasks/README.md`와 템플릿도 함께 갱신합니다.
5. `pnpm verify`를 실행합니다.
6. 빠른 런타임 확인이 필요하면 `pnpm smoke`, Docker 영향이 있으면 `pnpm smoke:compose`를 실행합니다.
7. task 완료 기준을 바꿨다면 `pnpm task:verify -- <TASK_ID>` 경로도 함께 맞춥니다.

## 주의할 점

- 문서만 바꾸고 실제 스크립트/가드를 바꾸지 않는 것
- 검증 명령과 task 완료 규칙이 어긋난 상태를 남기는 것
- 선택적 자동화를 하네스 본체보다 앞세우는 것
