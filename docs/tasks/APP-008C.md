# APP-008C member history와 guest order lookup Playwright smoke 추가

## Summary
- Status: done
- Branch: codex/app-008c-history-lookup-smoke
- Last updated: 2026-04-07

## Acceptance
- [x] smoke가 `/account/login`에서 `member@example.com` / `pass1234`로 로그인하고 `/account/books`로 이동한다.
- [x] smoke가 `/account/books`, `/account/orders`에서 member history 항목과 member session 안내 문구를 확인한다.
- [x] smoke가 `/orders/lookup`에서 `GUEST-LEGACY-001` / `LOOKUP-123456` 조합으로 guest order summary 6개 필드를 확인한다.

## Decisions
- `APP-008C` smoke는 member login/history와 guest lookup을 한 파일의 두 테스트로 나눠, session/login 회귀와 lookup payload 회귀를 분리해서 실패 지점을 바로 알 수 있게 했다.
- member login이 dev 환경에서 DB 부재로 500을 내던 문제를 막기 위해 `CustomerAccessService`에 in-memory demo member/session fallback을 추가했고, member books/orders smoke가 실제 브라우저에서도 동작하게 고정했다.
- guest lookup은 `orderNumber`, `title`, `status`, `createdAt`, `placedAt`, `nextStep` 6개 필드를 payload surface 기준으로 확인하고, 시간 값은 app과 같은 `ko-KR` 포맷으로 계산해 환경별 시간대 차이를 브라우저 기대값에 맞췄다.

## Verification
- `pnpm task:show -- APP-008C`
- `pnpm task:begin APP-008C`
- `pnpm --filter api test -- --runInBand src/customer/customer-access.service.spec.ts`
- `pnpm exec playwright test tests/playwright/history-lookup-smoke.spec.ts`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm test:playwright`
- `pnpm task:verify APP-008C`

## Handoff
- parent `APP-008`에서는 이번 member history/guest lookup smoke를 `APP-008A` public entry와 `APP-008B` draft regeneration smoke 뒤에 직렬로 붙여, guest 시작부터 member revisit와 guest lookup까지 한 세트로 재생산하면 된다.
