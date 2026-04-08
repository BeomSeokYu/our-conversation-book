# APP-010A 메인 페이지 정보 구조와 CTA 점검

## Summary
- Status: done
- Branch: codex/app-010a-home-audit
- Last updated: 2026-04-07

## Acceptance
- [x] 메인 페이지에서 현재 route와 맞지 않는 활성 nav/CTA 의미가 정리된다.
- [x] 메인 페이지의 secondary CTA/링크 라벨과 실제 목적지가 evaluator 관점에서 오해 없게 맞춰진다.
- [x] runtime 상태 영역은 demo 가능 여부와 제한 사항을 실제 동작 기준으로 설명하고, DB 미연결 상태가 있더라도 과도하게 blocker처럼 보이지 않게 정리된다.

## Decisions
- 홈 상단 nav는 `홈`을 명시적으로 active 처리하고 `공개 데모`, `업로드`, `회원 로그인`, `비회원 주문 조회`만 남겨 evaluator가 현재 위치와 바로 이동 가능한 고객-facing route를 한눈에 이해할 수 있게 정리했다.
- 메인 페이지의 CTA는 고객-facing 목적지만 가리키도록 유지했다. 상단과 hero는 `공개 데모 보기`, `게스트 제작 시작`으로 entry intent를 분명히 하고, 하단 패널의 예전 Storybook 성격 링크는 `회원 로그인 보기`로 바꿔 evaluator용 실제 route와 의미를 맞췄다.
- runtime 카드는 demo fixture availability를 우선 readiness로 보고, DB 연결 여부는 persisted member/order path 범위 설명으로만 다루도록 정리했다. 이를 위해 `GenerationStatus`에 `phaseLabel`과 `callout` 확장을 추가해 홈의 runtime 의미를 더 직접적으로 드러냈다.
- reviewer worker가 잡은 `phaseLabel` precedence 버그와 APP-010A verifier false positive 범위를 후속 수정해, 실제 홈 runtime wording과 task verifier가 같은 대상을 검증하도록 맞췄다.

## Verification
- `pnpm verify:fast`
  - passed
- `pnpm verify`
  - passed
- `pnpm exec playwright test tests/playwright/environment.spec.ts`
  - passed
- `pnpm task:verify APP-010A`
  - passed
- Added `APP-010A` task verifier coverage in `scripts/task-verifiers.mjs`
- reviewer findings 반영 후 `pnpm verify:fast`, `pnpm verify`, `pnpm exec playwright test tests/playwright/environment.spec.ts`, `pnpm task:verify APP-010A`를 다시 실행했고 모두 passed

## Handoff
- 홈 화면 기준 텍스트/CTA/phase wording은 정리됐고, 이후 `APP-010B/C/D`에서는 guest 제작, member 재방문, guest lookup 각 화면의 copy와 nav를 같은 기준으로 맞추면 된다.
- Playwright MCP 브라우저 세션은 기존 외부 세션 lock 때문에 재사용하지 않았고, 대신 repo Playwright spec으로 홈 화면 브라우저 체크를 수행했다.
- reviewer worker findings는 모두 반영했고, 현재 남은 수동 follow-up은 없다.
