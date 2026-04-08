# APP-006A account login route와 auth form 추가

## Summary
- Status: done
- Branch: codex/app-006a-account-login
- Last updated: 2026-04-07

## Acceptance
- [x] `/account/login` 화면에 `email`, `password` 입력과 `로그인`, `회원가입` 제출 액션이 존재한다.
- [x] 로그인 성공 시 `sessionToken`은 `localStorage.memberSessionToken`에 저장되고 `/account/books`로 이동하며, 회원가입 성공 시에는 `/account/login`에서 로그인 유도 메시지를 표시한다.
- [x] `localStorage.guestSessionToken`이 있으면 로그인/가입 요청에 `x-guest-session-token`으로 함께 전달한다.

## Decisions
- `/account/login`은 server page가 shell/navigation만 렌더링하고, 실제 auth 동작은 client component가 담당하게 분리했다. 이렇게 해서 localStorage, redirect, fetch header를 브라우저 경계 안에서 다룬다.
- `회원가입` 액션은 자동 로그인으로 이어가지 않고, `register` 성공 후 같은 `/account/login` 화면에서 로그인 유도 메시지를 표시하는 방식으로 정리했다. 계정 생성과 member session 발급을 분리해 사용자가 로그인 경계를 명확히 인지하게 한다.
- guest session 전달과 storage key 이름은 `apps/web/src/lib/account-auth-api.ts`로 모아 후속 `APP-006B/C`에서도 같은 경계를 재사용할 수 있게 했다.

## Verification
- `pnpm task:show -- APP-006A`
- `pnpm task:begin APP-006A`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-006A`

## Handoff
- error surface는 현재 간단한 inline message만 제공한다. loading/pending 세분화나 field-level validation은 후속 polishing에서 다룰 수 있다.
- `내 책`/`내 주문` 페이지는 아직 sessionToken을 실제로 읽어 API를 호출하지 않는다. 그 연결은 `APP-006B/C` 범위에서 이어질 가능성이 높다.
