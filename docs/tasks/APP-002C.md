# APP-002C AiSummarizer 계약과 mock/live implementation 분리

## Summary
- Status: done
- Branch: codex/app-002c-ai-summarizer-contracts
- Last updated: 2026-04-06

## Acceptance
- [x] `AiSummarizer` 인터페이스와 `MockAiSummarizer`, `LiveAiSummarizer` 구현이 정의된다.
- [x] mock implementation 이 fixture ID 기준으로 결정적인 결과를 반환한다.
- [x] runtime mode layer 가 summarizer implementation 선택을 한 경계에서 결정한다.

## Decisions
- `AiSummarizer` contract 는 fixture 기반 demo 시나리오와 이후 실제 live summarization 을 같은 경계로 다루기 위해 별도 폴더로 분리했다.
- `MockAiSummarizer` 는 `fixtures/index.json` 에서 summary/pagePlan 경로를 읽어 deterministic artifacts 를 반환한다.
- `LiveAiSummarizer` 는 실제 live pipeline 이 아직 없기 때문에 현재는 같은 contract 뒤에서 fixture artifacts 를 재생하는 placeholder 구현으로 둔다.
- runtime mode layer 는 `AiSummarizerRuntimeService` 에서만 구현 선택을 담당하고, controller 는 그 결과만 노출한다.

## Verification
- `pnpm --filter api test`
- `pnpm --filter api test:e2e`
- `pnpm test:task-harness`
- `node ./scripts/task-verification.mjs APP-002C`

## Handoff
- 실제 live summarization 은 아직 fixture replay placeholder 이므로, 후속 task 에서 OpenAI 호출을 붙일 때 `LiveAiSummarizer` 내부만 교체하면 된다.
- APP-002D 는 `/api/demo/:fixtureId` 와 `/api/demo/:fixtureId/artifacts` 를 사용해 web demo surface 를 구성하면 된다.
