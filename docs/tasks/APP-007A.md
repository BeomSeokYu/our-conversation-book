# APP-007A BookPrint adapter 계약과 mode selection 추가

## Summary
- Status: done
- Branch: codex/app-007a-bookprint-adapters
- Last updated: 2026-04-07

## Acceptance
- [x] `BookPrintClient` interface와 `DemoBookPrintClient` / `LiveBookPrintClient`는 `CreateBookInput/Result`, `FinalizeBookInput/Result`, `CreateEstimateInput/Result`, `CreateOrderInput/Result`를 공통으로 사용한다.
- [x] adapter 선택 규칙은 `BOOKPRINT_MODE=demo`면 demo, `BOOKPRINT_MODE=auto`면 key 존재 시 live 아니면 demo, `BOOKPRINT_MODE=live`면 key 존재 시 live 아니면 demo로 결정적으로 fallback 하며 demo fixture surface도 같은 resolveMode helper를 사용한다.
- [x] demo adapter 응답만으로 `createBook -> finalizeBook -> createEstimate -> createOrder` 테스트가 가능하다.

## Decisions
- `APP-007A`는 AI summarizer runtime과 같은 패턴으로 `bookprint` layer를 만들고, `DemoBookPrintClient` / `LiveBookPrintClient` / `BookPrintRuntimeService`를 분리해 후속 ordering action task가 그대로 주입해 쓰게 했다.
- live adapter는 아직 실제 외부 연동 대신 demo adapter 응답을 같은 계약으로 재생하는 방식으로 두고, implementation marker만 `live`로 바꿔 후속 task에서 외부 연동만 갈아끼우면 되게 했다.
- 공통 타입(`CreateBookInput/Result` 등)과 runtime `resolveMode()`를 한 군데로 모아, UI에 보이는 mode 표면과 실제 adapter 선택 규칙이 드리프트하지 않게 했다.

## Verification
- `pnpm task:show -- APP-007A`
- `pnpm task:begin APP-007A`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-007A`
- reviewer worker: no APP-007A code-level findings; transient `customer.e2e-spec.ts` 406 did not reproduce on rerun
- `pnpm task:done APP-007A`

## Handoff
- live adapter는 아직 deterministic demo 응답을 재생하는 placeholder다. 실제 BookPrint provider 연동과 secret validation hardening은 후속 ordering task에서 이어진다.
