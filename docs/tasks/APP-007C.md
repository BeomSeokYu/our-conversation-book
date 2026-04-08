# APP-007C 고객 주문 확인 read model과 guest lookup API 추가

## Summary
- Status: done
- Branch: codex/app-007c-customer-order-read-model
- Last updated: 2026-04-07

## Acceptance
- [x] `GET /api/account/orders` success 응답 각 item은 `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep`를 반환하고, member session이 없으면 기존 unauthorized contract를 유지한다.
- [x] `POST /api/orders/lookup`은 `{ orderNumber, lookupCode }`를 입력으로 받아 같은 6개 필드를 반환하며, invalid lookup은 내부 상세 없이 고객용 failure contract만 노출한다.
- [x] member history와 guest lookup은 shared order summary serializer/read model을 사용하고, `lookupCodeHash`, raw source, 내부 runtime 상태는 어떤 고객 응답에도 포함되지 않는다.

## Decisions
- member history와 guest lookup이 같은 6개 필드만 내보내도록 `CustomerOrderSummary` shared serializer/read model을 두고, 각 surface는 이 serializer만 사용하게 고정한다.
- guest lookup failure는 기존 404 customer-facing contract를 유지하고, `lookupCodeHash`나 내부 runtime 상태는 어떤 응답에도 포함하지 않는다.

## Verification
- `pnpm task:show -- APP-007C`
- `pnpm task:begin APP-007C`
- `pnpm --filter api test -- --runInBand src/customer/customer-access.service.spec.ts`
- `pnpm --filter api test:e2e -- --runInBand test/customer.e2e-spec.ts`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-007C`
- reviewer worker: no APP-007C code-level findings
- `pnpm task:done APP-007C`

## Handoff
- customer order data는 아직 demo/in-memory source에 가깝기 때문에, 실제 persistence/read model materialization은 후속 ordering 통합 task에서 이어질 수 있다.
