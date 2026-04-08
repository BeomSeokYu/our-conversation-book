# APP-006C guest order lookup UI 추가

## Summary
- Status: done
- Branch: codex/app-006c-guest-order-lookup
- Last updated: 2026-04-07

## Acceptance
- [x] `/orders/lookup` 화면에 `orderNumber`, `lookupCode` 입력과 조회 제출 액션이 존재한다.
- [x] public route에서 member session 없이 `POST /api/orders/lookup`을 호출하고, 조회 실패 시 내부 상세 없이 단일 실패 메시지를 표시한다.
- [x] 조회 성공 시 `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep`를 표시하고 submitting/loading 상태를 구분한다.

## Decisions
- `/orders/lookup`는 page-level client component가 public `POST /api/orders/lookup`만 호출하고, member session이나 account API에 기대지 않는 독립 guest retrieval flow로 둔다.
- 기존 `OrderLookupForm` block은 디자인 골격을 유지하되 입력값, submit handler, submitting state를 받을 수 있게만 확장해 route-local 마크업 포크를 피한다.
- 실패 메시지는 내부 상세를 숨기고 단일 customer-facing copy만 유지하며, 성공 시 `OrderSummaryPanel`에 주문 요약 6개 필드를 그대로 다시 보여준다.

## Verification
- `pnpm task:show -- APP-006C`
- `pnpm task:begin APP-006C`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-006C`
- reviewer worker: no APP-006C code-level findings
- `pnpm task:done APP-006C`

## Handoff
- guest lookup UI는 public API contract에 의존하므로, customer-facing failure copy나 response shape가 바뀌면 이 화면과 verifier를 함께 갱신해야 한다.
