# APP-003B episode grouping과 photo matching 규칙 추가

## Summary
- Status: done
- Branch: codex/app-003b-episode-matching
- Last updated: 2026-04-06

## Acceptance
- [x] 같은 calendar date의 구조화 메시지는 하나의 episode로 그룹핑되고, MVP에서는 시간 간격 기반 추가 분할을 하지 않는다.
- [x] photo asset은 `photoDate === episodeDate` 규칙으로만 매칭된다.
- [x] episode 출력은 최소 `episodeDate`, `messageIds`, `heroPhotoAssetId`, `matchedPhotoAssetIds`, `estimatedPageCount` 필드를 가진다.

## Decisions
- episode baseline 은 `EpisodeGroupingService` 하나로 두고, 같은 `YYYY-MM-DD` 날짜의 메시지는 시간 간격과 상관없이 하나의 episode 로만 묶는다.
- synthetic photo fixture 는 기존 `fixtures/index.json` 의 `photos` 배열은 유지하고, date-aware matching 용 metadata 는 `fixtures/photos/<fixtureId>/index.json` 에 분리해 기존 demo contract 를 깨지 않게 둔다.
- MVP 의 `estimatedPageCount` 는 photo 가 매칭되면 2, 아니면 1로 고정해 downstream draft/page planning 이 예측 가능한 최소 신호를 받도록 한다.

## Verification
- `pnpm --filter api test -- episode-grouping`
- `pnpm --filter api lint`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-003B`
- `pnpm task:done APP-003B`

## Handoff
- `txt-photo` fixture 는 photo metadata 가 2개 날짜만 가지므로, 실제 업로드 photo EXIF/date parsing 은 APP-003C 이후 파이프라인 단계에서 연결해야 한다.
- APP-003C 에서는 APP-003A raw source artifact 와 이번 episode grouping service 를 직접 이어 `deriveArtifactsForSource(sourceId)` 통합 경로를 만들면 된다.
