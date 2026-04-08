# APP-009A README setup과 evaluator quickstart 정리

## Summary
- Status: done
- Branch: codex/app-009a-readme-quickstart
- Last updated: 2026-04-07

## Acceptance
- [x] 루트 `README.md`에 `pnpm bootstrap:agent`, `pnpm dev`, `pnpm verify`, `pnpm smoke`, `pnpm test:playwright` 실행 명령이 순서대로 정리된다.
- [x] 루트 `README.md`에 public route(`/`, `/demo/*`, `/upload`, `/drafts/[id]`, `/order/preflight`, `/orders/lookup`)와 관련 API surface(`/api/health`, `/api/account/*`, `/api/orders/lookup`)가 명시된다.
- [x] 루트 `README.md`에 guest 제작/주문과 member 로그인/히스토리 모델이 설명된다.
- [x] README quickstart가 깨끗한 환경에서 그대로 따라갈 수 있도록 검증 범위와 전제 조건이 적힌다.

## Decisions
- 루트 `README.md`는 evaluator quickstart와 route/API/customer model만 먼저 담고, 샘플 계정·lookup 값과 full demo script는 후속 `APP-009B`로 넘겨 문서 책임을 분리했다.
- public route는 wildcard 표기만 남기지 않고 현재 실제 entry route(`/demo/txt-only`, `/demo/txt-photo`)도 함께 적어, evaluator가 바로 실행해볼 수 있는 문서로 고정했다.
- clean environment 설명은 `pnpm bootstrap:agent`가 `.env` 생성, dependency 설치, Prisma client generation을 수행한다는 전제까지 포함해 README만으로 첫 실행 경로를 따라갈 수 있게 했다.

## Verification
- `pnpm task:show -- APP-009A`
- `pnpm task:begin APP-009A`
- `task-master generate`
- `pnpm test:task-harness`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-009A`

## Handoff
- `APP-009B`에서 evaluator demo script와 샘플 계정/lookup 값을 문서화할 때 현재 README의 quickstart/route 섹션과 중복되지 않도록 책임을 분리해야 한다.
