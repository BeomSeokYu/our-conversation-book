# APP-005A email/password 고객 계정과 member session baseline 추가

## Summary
- Status: done
- Branch: codex/app-005a-member-session
- Last updated: 2026-04-07

## Acceptance
- [x] `CustomerAccount`는 `id`, `email`, `passwordHash`, `createdAt`, `updatedAt` 필드를 가진다.
- [x] `CustomerSession`은 `sessionToken`, `customerId`, `expiresAt` 필드를 가진다.
- [x] 비밀번호는 평문이 아니라 hash로 저장되고, 로그인/로그아웃이 `CustomerSession` 발급/삭제를 수행한다.

## Decisions
- 스키마의 `CustomerAccount`/`CustomerSession` 모델은 이미 존재했기 때문에, 이번 task는 in-memory customer access mock을 Prisma-backed account/session baseline으로 교체하는 데 집중했다.
- 비밀번호 hash는 새 dependency를 추가하지 않고 Node 내장 `crypto.scryptSync`로 처리했다. 이렇게 해서 repo-native 범위를 유지하면서도 plain SHA-256보다 password-specific한 hash 경계를 만들었다.
- demo account seed는 기존 `member@example.com` 계정이 있을 때 비밀번호를 덮어쓰지 않고 그대로 유지하도록 바꿨다. seed는 baseline 생성용일 뿐, persisted account를 mutate하지 않는다.
- books/orders/guest claim history는 아직 customer shell mock을 유지하고, member account/session만 Prisma에 저장했다. 이 split은 APP-005C/APP-006 이후 ownership/persistence 작업에서 실제 데이터 모델로 이어붙일 예정이다.

## Verification
- `pnpm task:next`
- `pnpm task:show -- APP-005A`
- `pnpm task:begin APP-005A`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-005A`
- `pnpm task:done APP-005A`

## Handoff
- account/session은 Prisma-backed 이지만 books/orders/history와 guest claim 결과는 아직 service-local mock state다. 이후 ownership task에서 `Draft`/`BookOrder`와 실제로 연결해야 한다.
- demo account seeding은 이제 기존 계정을 덮어쓰지 않는다. 운영/실데이터 환경에서는 별도 seed 경로로 더 분리하는 편이 안전하다.
- customer e2e는 PrismaService stub을 override해서 account/session 경계를 검증한다. 실제 DB를 포함한 통합 검증은 상위 auth/ownership task 또는 smoke 단계에서 추가될 수 있다.
