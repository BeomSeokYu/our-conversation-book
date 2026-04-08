# APP-002A synthetic demo fixture bundle과 deterministic fixture index 추가

## Summary
- Status: done
- Branch: codex/app-002a-fixture-bundle
- Last updated: 2026-04-06

## Acceptance
- [x] synthetic Kakao chat txt fixture가 txt-only, txt-plus-photo 두 경로 모두 준비된다.
- [x] photo fixture, mock summary JSON, mock page plan JSON이 같은 fixture ID 아래 정리된다.
- [x] fixture index/metadata가 결정적(deterministic)이고 실제 개인 데이터에 의존하지 않는다.

## Decisions
- fixture bundle 은 내부 브리프 초안대로 `fixtures/kakao`, `fixtures/photos`, `fixtures/ai` 와 루트 `fixtures/index.json` 구조를 사용한다.
- fixture ID 는 `txt-only`, `txt-photo` 두 개로 고정하고, 이후 web/API/demo surface 가 같은 ID 를 공유하도록 만든다.
- photo asset 은 퍼블릭 레포에서 안전한 synthetic SVG 로 저장하고, mock summary/page plan JSON 역시 fixture ID 별 deterministic 출력으로 둔다.

## Verification
- `pnpm test:task-harness`
- `node ./scripts/task-verification.mjs APP-002A`
- `find fixtures -maxdepth 3 -type f | sort`

## Handoff
- APP-002B 는 `fixtures/index.json` 을 shared contract 로 읽어 effective mode 와 demo metadata 응답 shape 를 API 에 노출하면 된다.
- APP-002C 는 같은 fixture ID 를 기준으로 `AiSummarizer` mock/live implementation 을 분리하면 된다.
