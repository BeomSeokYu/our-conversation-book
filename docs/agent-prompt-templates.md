# 에이전트 프롬프트 템플릿

이 문서는 이 저장소 하네스를 타도록 에이전트에게 작업을 맡길 때 사용하는 표준 프롬프트를 정리합니다.

핵심 원칙은 다음과 같습니다.

- 가능하면 긴 파일 목록을 사람이 매번 직접 쓰지 않는다.
- 먼저 `Task Master`에서 작업을 선택한다.
- 에이전트는 `AGENTS.md`와 관련 role/workflow 문서를 먼저 읽는다.
- 구현 후에는 repo-native 검증 명령을 실행한다.
- 가능하면 수동 작성보다 자동 생성 프롬프트를 우선 사용한다.

## 가장 짧은 프롬프트

에이전트 런타임이 repo-local 문서를 자동으로 읽는 편이라면 아래 정도로도 충분합니다.

```text
이 레포 하네스대로 작업해.
Task Master의 현재 작업 기준으로 진행하고,
구현 후 필요한 검증과 task 상태 갱신까지 해.
```

## 권장 프롬프트

조금 더 안정적으로 하네스를 타게 하려면 아래 형식을 권장합니다.

```text
AGENTS.md와 docs/agent-workflow.md를 먼저 읽고,
Task Master 작업 APP-001 기준으로 진행해.
관련 role/workflow 문서를 선택해서 읽은 뒤 구현하고,
`docs/tasks/APP-001.md`에 결정과 검증 메모를 남기고,
작업 후 필요한 검증(`pnpm verify:fast`, `pnpm verify`, `pnpm smoke`, `pnpm smoke:compose`, `pnpm test:playwright`)을 판단해서 실행해.
완료 전에는 `pnpm task:verify -- APP-001`로 acceptance criteria를 확인하고, 마지막으로 task 상태도 갱신해.
```

## 자동 생성 명령

이 저장소는 task에 맞는 시작 프롬프트를 자동 생성할 수 있습니다.

### 다음 작업 기준 프롬프트 생성

```bash
pnpm task:prompt:next
```

### 특정 작업 기준 프롬프트 생성

```bash
pnpm task:prompt -- APP-001
```

또는 Task Master 숫자 ID도 가능합니다.

```bash
pnpm task:prompt -- 2
```

## 기본 실행 경로

기본 경로는 하나의 task를 현재 브랜치에서 끝까지 구현하고, repo-native 검증으로 닫는 방식입니다.

```bash
pnpm task:next
pnpm task:prompt:next
```

필요하면 프롬프트에 역할 범위를 더 명시하거나, 메인 에이전트가 역할 파일을 참고해 작업을 나눠 진행할 수 있습니다. 다만 최종 검증과 task 상태 갱신은 항상 현재 브랜치에서 수행합니다.

## 언제 긴 프롬프트가 필요한가

아래 경우에는 자동 생성 프롬프트 대신 조금 더 구체적으로 적는 것이 좋습니다.

- 특정 역할만 강하게 지정하고 싶을 때
- UI만 수정하거나 API만 수정해야 할 때
- smoke / Playwright 실행 여부를 명시하고 싶을 때
- PRD 파싱처럼 `Task Master AI` 자체 명령을 실행시킬 때

## 중요한 한계

이 자동화는 “에이전트가 하네스를 따르기 쉽게 만드는 것”이지, 모든 외부 에이전트가 무조건 하네스를 따르게 만드는 것은 아닙니다.

강제되는 부분은 hook, CI, repo-native 스크립트이고,
문서 기반 규칙은 에이전트가 repo 문서를 읽을수록 더 잘 작동합니다.
