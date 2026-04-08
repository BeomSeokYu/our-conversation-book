# APP-003C parser-persistence 통합 테스트 경로 추가

## Summary
- Status: done
- Branch: codex/app-003c-pipeline-tests
- Last updated: 2026-04-06

## Acceptance
- [x] `deriveArtifactsForSource(sourceId)` 서비스 entrypoint가 raw source -> parsed messages -> episodes 저장까지 수행한다.
- [x] fixture -> messages -> episodes -> persistence 경로가 integration test로 덮인다.
- [x] parser/grouping 회귀는 `message count`, `episode count`, `heroPhotoAssetId` 차이로 테스트 실패가 난다.

## Decisions
- `ParsedArtifact` 는 `(rawSourceId, artifactType)` unique 키를 가지게 바꿔, 같은 raw source 에 대해 `normalized_messages` 와 `derived_episodes` 를 중복 create 대신 upsert 로 갱신한다.
- `KakaoArtifactPipelineService` 는 raw source 내용에서 파싱을 다시 계산하고, fixture chat path 와 `fixtures/index.json` 을 연결해 photo metadata 가 있는 경우에만 episode photo matching 을 적용한다.
- 통합 테스트는 실제 fixture 파일과 실제 parser/grouping service 를 쓰되, persistence 는 in-memory Prisma stub 으로 흉내 내서 CI 친화적으로 유지한다.

## Verification
- `pnpm db:generate`
- `pnpm --filter api test -- kakao-artifact-pipeline`
- `pnpm --filter api lint`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-003C`
- `pnpm task:done APP-003C`

## Handoff
- 현재 pipeline 은 fixture photo metadata 가 있는 경우에만 photo match 를 붙인다. 실제 upload photo 의 EXIF/date 추론은 후속 live upload 단계에서 별도 source 로 합쳐야 한다.
- APP-003 상위 task 를 닫을 때는 이번 `derived_episodes` artifact 와 다음 consumer 사이를 실제 API/draft flow 에 연결하는 마지막 확인이 남아 있다.
