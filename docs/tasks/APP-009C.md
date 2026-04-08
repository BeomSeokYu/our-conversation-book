# APP-009C Storybook review path와 운영 문서 정리

## Summary
- Status: done
- Branch: codex/app-009c-ops-docs
- Last updated: 2026-04-07

## Acceptance
- [x] Storybook 실행 명령(`pnpm --filter web storybook`)과 검토 대상 block 목록은 `demo selector`, `upload block`, `draft card`, `draft page editor`, `account history card`, `order lookup form`으로 고정한다.
- [x] handoff 문서에는 guest draft 재방문 제한, guest order lookup 입력값, member history 범위가 각각 적힌다.
- [x] 최종 문서 세트가 `README.md`, demo script 문서, Storybook/ops handoff 문서의 역할을 구분하고 public route, member route, guest lookup route, Storybook block 범위를 빠짐없이 설명한다.

## Decisions
- `APP-009C`는 별도 문서 [docs/storybook-ops-handoff.md](/Users/beomseok/dev/GitRepo/our-conversation-book/docs/storybook-ops-handoff.md)로 Storybook review path와 customer support 메모를 분리해 `README.md`, demo script 문서와 역할이 겹치지 않게 유지한다.
- acceptance의 block 이름과 실제 story title이 완전히 일치하지 않는 경우(`account history card` -> `Blocks/AccountDashboard`, `upload block` -> `Blocks/UploadDropzone`)가 있어 handoff 문서에는 canonical block label과 실제 story/file 매핑을 같이 적었다.
- member/guest support 메모는 현재 Playwright smoke와 customer-facing route 범위에 맞춰 guest draft 재방문 제한, guest lookup 입력값, member books/orders 범위까지만 고정했다.

## Verification
- `pnpm task:show -- APP-009C`
- `pnpm task:begin APP-009C`
- `pnpm task:init-doc APP-009C`
- `pnpm test:task-harness`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-009C`

## Handoff
- parent `APP-009`에서는 `README.md`, `docs/evaluator-demo-script.md`, `docs/storybook-ops-handoff.md` 세 문서의 링크 관계와 handoff 흐름만 최종으로 한 번 더 정리하면 된다.
