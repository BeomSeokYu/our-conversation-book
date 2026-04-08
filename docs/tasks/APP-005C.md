# APP-005C customer auth/session API contract 추가

## Summary
- Status: done
- Branch: codex/app-005c-account-api
- Last updated: 2026-04-07

## Acceptance
- [x] `POST /api/account/register`는 `{ email, password }` body를 받고 `{ customer, claimedGuestSession }`를 반환한다.
- [x] `POST /api/account/login`은 `{ email, password }` body와 선택적 `x-guest-session-token` header를 받고 `{ sessionToken, customer, historyCounts, claimedGuestSession }`를 반환한다.
- [x] `POST /api/account/logout`, `GET /api/account/session`, `GET /api/account/books`, `GET /api/account/orders`가 존재하고 member session 없이는 401을 반환한다.

## Decisions
- customer controller의 `/api/account/**` surface는 이미 있었기 때문에, 이번 task는 response shape와 member-only 401 경계를 계약 수준으로 고정하는 데 집중했다.
- `GET /api/account/session`도 books/orders와 같은 member-only 경계로 맞춰서, 세션이 없으면 unauthenticated payload 대신 401을 반환하도록 정리했다.
- register/login e2e는 guest session claim과 auth/session contract를 함께 확인하고, password hash는 응답에 노출되지 않도록 유지했다.

## Verification
- `pnpm task:show -- APP-005C`
- `pnpm task:begin APP-005C`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-005C`
- `pnpm task:done APP-005C`

## Handoff
- account/session API contract는 정리됐지만, 여전히 header token 기반이다. cookie/session middleware나 refresh strategy는 후속 auth task에서 추가될 수 있다.
- books/orders/history payload는 아직 service-local mock history를 반환한다. 이후 APP-006/상위 APP-005에서 실제 ownership query로 교체해야 한다.
