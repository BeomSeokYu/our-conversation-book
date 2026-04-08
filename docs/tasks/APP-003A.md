# APP-003A raw source 저장과 Kakao export(csv/txt) parse baseline 추가

## Summary
- Status: done
- Branch: codex/app-003a-raw-parse
- Last updated: 2026-04-06

## Acceptance
- [x] API 또는 서비스가 Kakao export fixture(txt/csv)를 raw source record로 수용한다.
- [x] Kakao export fixture(txt/csv)가 발화자/시간/본문 기준의 구조화 메시지로 파싱된다.
- [x] raw source와 parsed artifact의 연결 정보가 persistence 경로에 남는다.

## Decisions
- Prisma 에 `RawSource` 와 `ParsedArtifact` 모델을 추가하고, APP-003A 단계에서는 `provider + format + content + metadata` 와 `normalized_messages` payload 를 relation 으로 묶는 최소 persistence 경로만 먼저 만든다.
- parser 는 `KakaoExportParserService` 에서 macOS `csv`, Windows `txt`, 그리고 기존 synthetic txt fixture 를 같은 `speaker / sentAt / text / kind / source` 메시지 모델로 normalize 한다.
- raw source 저장은 파일에서 읽은 decoded text 를 그대로 보존하고, parsed artifact 쪽에만 normalized metadata/messages JSON 을 남겨 raw/derived 경계를 분리한다.
- fixture 기반 baseline 은 `KakaoRawSourceService.ingestFixture()` 로 열고, upload 경로는 같은 서비스의 `ingestRawSource()` 로 이어지게 둔다.

## Verification
- `pnpm db:generate`
- `pnpm --filter api test -- kakao`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm smoke`
- `pnpm task:verify APP-003A`
- `pnpm task:done APP-003A`

## Handoff
- 현재 workspace 에서는 `ref/private` 아래 실제 샘플 파일이 보이지 않아, 공개 synthetic sample (`fixtures/kakao/format-samples`) 기준으로 baseline 을 검증했다.
- APP-003B 에서는 이 normalized message artifact 를 입력으로 episode grouping / photo matching 규칙을 이어서 얹으면 된다.
