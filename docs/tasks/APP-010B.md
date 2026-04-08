# APP-010B public demo와 guest 제작 흐름 화면 점검

## Summary
- Status: done
- Branch: codex/app-010b-guest-flow-audit
- Last updated: 2026-04-07

## Acceptance
- [x] `/demo/*`, `/upload`, `/drafts/[id]`, `/order/preflight`에서 단계 제목, CTA, 상태 카피가 guest 제작 흐름과 맞게 정리된다.
- [x] public demo와 guest 제작 화면 사이의 이동 링크가 현재 실제 flow 순서와 맞고 오해를 주지 않는다.
- [x] draft review/regenerate와 order preflight 설명이 explicit action 경계와 guest 재방문 제한을 일관되게 전달한다.

## Decisions
- 공개 데모 화면은 fixture contract 자체보다 guest 루프의 다음 단계가 더 명확히 보이도록 하단 패널을 `게스트 제작 시작` 중심으로 바꾸고, 다른 데모 전환은 secondary CTA로 유지했다.
- 업로드와 draft 검토 화면은 guest 제작 경로만 따라가도록 nav/CTA를 다시 맞췄다. `내 책`처럼 member 전용 의미를 주는 링크는 guest flow surface에서 제거하고, `공개 데모 -> 업로드 -> 초안 검토 -> 주문 직전 확인` 순서를 그대로 따라가게 정리했다.
- draft 상세와 order preflight 설명에는 `같은 브라우저 세션` 범위와 `주문 후에만 lookup 의미가 생긴다`는 경계를 명시적으로 넣어, guest 재방문 제한과 explicit action 경계를 같은 언어로 전달하도록 맞췄다.
- web layout에는 shared UI token stylesheet를 직접 불러오도록 추가해, 이번 screen audit에서 맞춘 customer-facing surface가 실제 앱에서도 같은 token contract로 보이도록 고정했다.
- `APP-010B` verifier는 route 소스와 Playwright smoke를 함께 확인하도록 구현해, guest flow CTA가 다시 member/history 경로로 어긋나지 않게 고정했다.

## Verification
- `pnpm verify:fast`
  - passed
- `pnpm verify`
  - passed
- `pnpm exec playwright test tests/playwright/public-smoke.spec.ts tests/playwright/draft-smoke.spec.ts tests/playwright/integrated-smoke.spec.ts`
  - passed
- `pnpm task:verify APP-010B`
  - passed
- Added `APP-010B` task verifier coverage in `scripts/task-verifiers.mjs`

## Handoff
- guest flow 기준 nav/CTA/copy는 정리됐고, 다음 `APP-010C`에서는 member 재방문 화면이 guest flow 문구와 섞이지 않도록 분리된 언어를 유지하면 된다.
- order preflight는 여전히 live ordering action 자체를 실행하지 않는 설명용 단계이므로, 후속 ordering task에서 실제 액션을 붙일 때 현재의 `lookup은 주문 후에만 의미가 있다`는 경계 문구를 유지하는 편이 안전하다.
- reviewer 워커 대신 현재 diff 기준 수동 리뷰를 수행했고, 추가 findings 없이 `APP-010B` 범위에서는 그대로 닫아도 되는 상태로 판단했다.
