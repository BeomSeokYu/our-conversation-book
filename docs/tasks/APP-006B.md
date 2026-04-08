# APP-006B member books/orders history UI 추가

## Summary
- Status: done
- Branch: codex/app-006b-member-history
- Last updated: 2026-04-07

## Acceptance
- [x] `/account/books`, `/account/orders`는 `localStorage.memberSessionToken`을 읽어 각각 `/api/account/books`, `/api/account/orders`를 호출하고 `id`, `title`, `status`, `updatedAt` / `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep` 필드를 렌더링한다.
- [x] member session이 없거나 `401`이 반환되면 stale token을 정리하고 두 화면 모두 `/account/login`으로 리다이렉트된다.
- [x] loading, error, empty 중 현재 상태를 설명하는 UI가 최소 한 번씩 존재한다.

## Decisions
- `/account/books`와 `/account/orders`는 server page가 navigation shell만 렌더링하고, 실제 member history fetch/redirect/state handling은 공용 client component가 담당하게 분리한다.
- `memberSessionToken` 저장/정리와 account history fetch는 `apps/web/src/lib/account-history-api.ts`로 모아 books/orders 두 화면이 같은 인증 경계를 재사용하도록 정리한다.
- missing token과 `401`은 모두 stale session으로 취급해 token을 정리하고 `/account/login`으로 보내며, loading/error/empty는 동일한 상태 패널 문구로 노출한다.

## Verification
- `pnpm task:show -- APP-006B`
- `pnpm task:begin APP-006B`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-006B`
- `pnpm task:done APP-006B`

## Handoff
- `/api/account/books`, `/api/account/orders`는 아직 service-local mock history 응답을 반환한다. UI는 real fetch 경계를 사용하지만 persistence-backed history는 후속 backend task에서 이어질 수 있다.
- member history는 client-side token + fetch 기준으로 동작한다. cookie/session middleware나 SSR auth gate는 후속 auth hardening에서 이어질 수 있다.
