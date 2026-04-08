# APP-002B demo metadata contract와 effective mode API 표면 추가

## Summary
- Status: done
- Branch: codex/app-002b-runtime-contracts
- Last updated: 2026-04-06

## Acceptance
- [x] API가 fixture ID 기준 demo metadata와 effective AI/Book Print mode를 응답으로 노출한다.
- [x] fixture metadata shape 가 web 과 API 사이의 shared contract 로 고정된다.
- [x] live key가 없을 때 mock/demo 경로로 결정적으로 fallback 된다.

## Decisions
- demo metadata 응답은 `/api/demo/:fixtureId` 에서 제공하고, fixture source of truth 는 `fixtures/index.json` 으로 유지한다.
- mode 표면은 `configured` 와 `effective` 를 함께 노출해 web 이 환경변수를 추정하지 않고 API 계산 결과를 그대로 표시할 수 있게 한다.
- `auto` 모드에서는 `OPENAI_API_KEY` 가 없으면 `mock`, `BOOKPRINT_API_KEY` 가 없으면 `demo` 로 fallback 한다.
- fixture metadata contract 는 `fixtures/index.json` 의 shape 와 `DemoFixtureRecord` / `DemoFixtureResponse` 타입으로 함께 고정한다.

## Verification
- `pnpm --filter api test`
- `pnpm --filter api test:e2e`
- `pnpm test:task-harness`
- `node ./scripts/task-verification.mjs APP-002B`

## Handoff
- APP-002D 는 `/api/demo/:fixtureId` 응답을 web demo selector 와 effective mode surface 에 연결하면 된다.
- APP-002C 는 현재 mode contract 를 유지한 채 `AiSummarizer` mock/live implementation 을 같은 fixture ID 기준으로 붙이면 된다.
