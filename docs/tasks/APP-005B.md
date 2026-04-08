# APP-005B guest session과 draft/order ownership model 추가

## Summary
- Status: done
- Branch: codex/app-005b-guest-ownership
- Last updated: 2026-04-07

## Acceptance
- [x] `GuestSession`은 `browserKey`, `createdAt`, `updatedAt` 필드를 가진다.
- [x] guest draft/order 요청은 `x-guest-session-token`으로 현재 브라우저 세션을 식별한다.
- [x] 회원 가입/로그인 시 `x-guest-session-token`으로 전달된 현재 세션의 draft/order만 계정으로 이관되고, 이전 guest 주문은 이관되지 않는다.

## Decisions
- schema에는 이미 `GuestSession`, `Draft.guestSessionId`, `BookOrder.guestSessionId`가 있었기 때문에, 이번 task는 customer service와 테스트에서 현재 guest session claim 경계를 명확히 고정하는 데 집중했다.
- customer service에는 `guest-session-demo`와 `guest-session-previous` fixture를 함께 두고, register/login 시 전달된 현재 `x-guest-session-token`만 claim 하도록 유지했다.
- demo guest session fixture와 `GuestSession` row seed는 테스트 환경에서만 생성되도록 제한해, 일반 런타임 재시작 후 이전 demo guest session이 다시 claim 가능해지는 문제를 막았다.
- legacy guest lookup 주문(`GUEST-LEGACY-001`)은 lookup 전용 흐름으로 남겨 두고, current session claim과 섞이지 않게 분리했다.

## Verification
- `pnpm task:next`
- `pnpm task:show -- APP-005B`
- `pnpm task:begin APP-005B`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-005B`
- `pnpm task:done APP-005B`

## Handoff
- guest ownership은 아직 customer service-local mock state와 테스트 fixture 기준이다. 이후 실제 `Draft`/`BookOrder` persistence와 연결할 때는 `guestSessionId` 기준 query/update 경계를 Prisma로 옮겨야 한다.
- current session claim demo는 이제 테스트 환경에서만 seed된다. 로컬/운영 환경의 실제 guest token 발급은 후속 task에서 별도 구현이 필요하다.
- current session claim과 legacy guest lookup은 분리돼 있지만, 브라우저별 guest token 발급/회전 자체는 아직 구현되지 않았다. 그 부분은 후속 auth/ownership task에서 다루면 된다.
