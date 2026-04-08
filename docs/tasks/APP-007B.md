# APP-007B 명시적 ordering action 경로 추가

## Summary
- Status: done
- Branch: codex/app-007b-order-actions
- Last updated: 2026-04-07

## Acceptance
- [x] `createBook`, `finalizeBook`, `createEstimate`, `createOrder`는 각각 개별 action surface에서만 호출되고, read-only/customer endpoint는 `BookPrintClient`를 직접 호출하지 않는다.
- [x] 각 ordering action은 request/response contract가 독립적으로 테스트 가능하며 `create/finalize` 와 `estimate/order`가 명시적으로 구분된다.
- [x] demo/live adapter 모두 같은 ordering action service를 통해 호출된다.

## Decisions
- `APP-007B`는 BookPrint adapter 자체를 늘리지 않고, `OrderingActionsService`가 `BookPrintRuntimeService`를 통해 demo/live client를 선택한 뒤 explicit action surface만 노출하도록 분리한다.
- action route는 `POST /api/order-actions/books`, `POST /api/order-actions/books/finalize`, `POST /api/order-actions/estimates`, `POST /api/order-actions/orders`로 나눠 `create/finalize` 와 `estimate/order`가 응답 키 수준에서도 섞이지 않게 한다.
- customer read path(`GET /api/account/orders`, `POST /api/orders/lookup`)는 기존 customer service에 남겨 BookPrint action runtime과 분리된 read-only surface로 유지한다.

## Verification
- `pnpm task:show -- APP-007B`
- `pnpm task:begin APP-007B`
- `pnpm --filter api test -- --runInBand src/ordering-actions/ordering-actions.service.spec.ts`
- `pnpm --filter api test:e2e -- --runInBand test/ordering-actions.e2e-spec.ts`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-007B`
- reviewer worker: no APP-007B code-level findings
- `pnpm task:done APP-007B`

## Handoff
- live adapter는 아직 demo-backed placeholder이므로, `APP-007B`는 explicit action surface와 wiring을 고정하는 단계다. 실제 provider semantics hardening은 후속 ordering task에서 이어진다.
