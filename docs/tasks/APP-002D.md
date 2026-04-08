# APP-002D web demo selector와 effective mode UI 표면 추가

## Summary
- Status: done
- Branch: codex/app-002d-web-demo-surface
- Last updated: 2026-04-06

## Acceptance
- [x] web이 txt-only, txt-plus-photo demo selector를 같은 fixture ID 기준으로 노출한다.
- [x] web UI에 effective AI mode와 effective Book Print mode가 드러난다.
- [x] fixture와 runtime 정보는 API 또는 shared metadata를 통해 소비되고, 중복 하드코딩되지 않는다.

## Decisions
- web 은 `apps/web/src/lib/demo-api.ts` helper 를 통해 `/api/demo/:fixtureId` contract 만 읽고, fixture metadata 를 화면에서 다시 하드코딩하지 않는다.
- 홈 화면은 두 fixture (`txt-only`, `txt-photo`) 를 동시에 읽어 selector option 과 effective mode surface 를 만든다.
- `/demo/[demoId]` 는 같은 contract 를 재사용해 선택된 fixture detail 과 mode 를 보여주고, invalid fixture 는 `notFound()` 로 처리한다.

## Verification
- `pnpm --filter web lint`
- `pnpm --filter web build`
- `pnpm --filter web build-storybook`
- `node ./scripts/task-verification.mjs APP-002D`

## Handoff
- `txt-photo` fixture ID 는 현재까지 유지되지만, label/description 은 txt-plus-photo 의미로 노출한다. parser 단계에서 실제 csv/txt ingest naming 을 다시 다듬을 수 있다.
- 다음 task 는 APP-003A 로 넘어가거나, 원하면 APP-002 상위 task를 닫기 전에 APP-002 전체를 한 번 더 리뷰할 수 있다.
