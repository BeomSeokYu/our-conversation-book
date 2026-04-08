# Task Master 작업공간

이 저장소는 이제 실제 Task Master 프로젝트 구조를 사용하고, 그 위에 Codex 친화적인 helper 레이어를 얹고 있습니다.

## 핵심 파일

- `.taskmaster/config.json`: Task Master 모델과 프로젝트 설정
- `.taskmaster/state.json`: 현재 태그 포인터
- `.taskmaster/tasks/tasks.json`: `task-master`가 읽는 태그 기반 task 저장소
- `.taskmaster/tasks/task_*.md`: `task-master generate`로 생성되는 task 파일

주의:

- source of truth는 항상 `.taskmaster/tasks/tasks.json`
- `task_*.md`는 generated view
- generated view는 다시 만들 수 있는 산출물입니다

## 권장 명령

- `task-master list`
- `task-master next`
- `task-master show 2`
- `task-master set-status 2 in-progress`
- `task-master generate`

## Codex helper 명령

- `pnpm task:list`
- `pnpm task:next`
- `pnpm task:show -- APP-001`
- `pnpm task:start -- APP-001`
- `pnpm task:done -- APP-001`
- `pnpm task:branch -- APP-001`

helper 명령은 `APP-001` 같은 legacy ID와 Task Master 숫자 ID를 모두 이해합니다.

## AI 기반 명령

현재 이 저장소는 `codex-cli`를 기준으로 Task Master AI를 사용합니다.

- 우선 경로: `codex login`
- 대체 경로: `OPENAI_API_KEY`

`parse-prd`, `expand`, `update-task`, `add-task` 같은 AI 명령을 쓰기 전에 `codex` 인증 상태를 먼저 확인하세요.

```bash
codex login status
```
