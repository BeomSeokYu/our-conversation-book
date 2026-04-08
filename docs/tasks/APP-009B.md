# APP-009B guest/member demo script와 mode 설명 정리

## Summary
- Status: done
- Branch: codex/app-009b-demo-script
- Last updated: 2026-04-07

## Acceptance
- [x] demo script 문서가 `public demo -> draft review/regenerate -> order preflight -> member login -> member books/orders -> guest order lookup` 순서를 정확히 포함한다.
- [x] guest lookup 샘플 값 `GUEST-LEGACY-001`, `LOOKUP-123456`과 member demo 계정 `member@example.com`, `pass1234`가 문서에 적힌다.
- [x] AI/Book Print mode의 `auto/live/mock/demo` 의미와 확인 위치(`/`, `/demo/*`의 runtime surface)가 문서에 적힌다.

## Decisions
- evaluator 시연 순서는 `tests/playwright/integrated-smoke.spec.ts`의 실제 browser flow를 canonical source로 삼아 문서와 smoke가 어긋나지 않게 고정했다.
- `APP-009B`는 별도 문서 [docs/evaluator-demo-script.md](/Users/beomseok/dev/GitRepo/our-conversation-book/docs/evaluator-demo-script.md)로 demo script를 분리하고, README는 quickstart 중심으로 남겨 문서 책임을 나눴다.
- mode 설명은 AI와 Book Print가 서로 다른 fallback(`mock`, `demo`)을 쓰는 점을 함께 적어 evaluator가 `/`와 `/demo/*` runtime surface에서 바로 확인할 수 있게 했다.

## Verification
- `pnpm task:show -- APP-009B`
- `pnpm task:begin APP-009B`
- `pnpm task:init-doc APP-009B`
- `pnpm test:task-harness`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-009B`

## Handoff
- `APP-009C`에서 Storybook/ops handoff 문서를 만들 때 이 demo script 문서와 README가 어떤 문서를 먼저 읽어야 하는지 링크로 연결해주면 된다.
