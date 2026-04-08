# QA 와 릴리스 워크플로우

## 이런 때 사용

- 런타임 동작이 바뀌었을 때
- Docker 파일이 바뀌었을 때
- verification 또는 smoke 동작이 바뀌었을 때
- 작업을 완료하거나 첫 커밋 경계에 올릴 때

## 순서

1. `pnpm verify`를 실행합니다.
2. 빠른 런타임 점검이 필요하면 `pnpm smoke`를 실행합니다.
3. 런타임 또는 Docker 변경이 있으면 `pnpm smoke:compose`를 실행합니다.
4. task 문서(`docs/tasks/<TASK_ID>.md`)에 결정, 검증, 핸드오프 메모를 반영합니다.
5. task 파일이 바뀌었으면 `.taskmaster/tasks/task_*.md`를 다시 생성하거나 다시 읽습니다.
6. `pnpm task:verify -- <TASK_ID>`로 task acceptance criteria와 task 문서를 확인합니다.
7. task 상태와 브랜치 이름이 맞는지 확인합니다.

## 완료 기준

- verify 통과
- 필요한 smoke 통과
- task-specific acceptance verifier 통과
- task 문서에 TODO와 미체크 acceptance 항목이 남아 있지 않음
- task 상태와 repo 상태가 일치함
- 핸드오프 메모에 남은 수동 체크가 있으면 명시됨
