# APP-004A draft 목록/상세 route 추가

## Summary
- Status: done
- Branch: codex/app-004a-review-routes
- Last updated: 2026-04-06

## Acceptance
- [x] `GET /drafts`에 대응하는 목록 화면과 `GET /drafts/[id]`에 대응하는 상세 화면이 존재한다.
- [x] 상세 화면은 제목, 요약, 대표 사진, 페이지 타입, hidden 상태 편집 영역을 각각 별도 섹션으로 렌더링한다.
- [x] loading, empty, error 상태가 각 화면에서 독립적으로 렌더링된다.

## Decisions
- draft route는 아직 없는 API와 강결합하지 않기 위해 `apps/web/src/lib/draft-review-api.ts`의 mock-first data utility를 사용하고, 목록/상세가 같은 fixture 데이터를 공유하도록 정리했다.
- 상태 점검은 `loading.tsx`, `error.tsx`, page 내부 empty branch를 목록/상세 각각에 따로 두고, 공개 UI에는 QA용 상태 토글을 노출하지 않도록 유지했다.
- 상세 편집 UI는 title, summary, hero photo, page type, hidden state만 노출하고, 저장/persistence/provenance 연결은 APP-004B/C로 넘기기 위해 로컬 입력 shell 수준에서 멈췄다.

## Verification
- `pnpm task:next`
- `pnpm task:show -- APP-004A`
- `pnpm task:begin APP-004A`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-004A`
- `pnpm task:done APP-004A`

## Handoff
- 대표 사진은 remote mock asset을 plain `<img>`로 렌더링한다. 실제 이미지 최적화와 persistence 연결은 이후 live data/API 경계가 정해질 때 `next/image` 또는 asset pipeline과 함께 다시 결정하면 된다.
- 목록/상세의 empty/error는 route boundary 자체는 이미 분리돼 있고, 공개 route에서는 테스트용 상태 토글을 노출하지 않는다. 실제 서버 fetch 상태로 바뀌면 같은 boundary를 유지한 채 data layer만 교체하면 된다.
