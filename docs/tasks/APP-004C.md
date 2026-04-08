# APP-004C preserve_user_edits 재생성 UX 추가

## Summary
- Status: done
- Branch: codex/app-004c-regeneration-flow
- Last updated: 2026-04-07

## Acceptance
- [x] draft 상세에서 `재생성` 액션을 수행할 수 있다.
- [x] 재생성 요청은 `draftId`와 `preserveUserEdits: true`를 포함한다.
- [x] 재생성 이후 `userEdited=true`였던 title/summary/heroPhoto/pageType/hidden 값은 그대로 유지된다.

## Decisions
- 재생성 요청 계약은 `apps/web/src/lib/draft-review-api.ts`에 `buildDraftRegenerationRequest(draftId)` 형태로 두고, 현재 단계에서는 항상 `preserveUserEdits: true`를 반환하도록 고정했다.
- 재생성 적용은 client-local draft state에서 수행하고, 각 필드는 `userEdited.<field>`가 `true`면 이전 값을 그대로 두고 `false`일 때만 새 AI 제안으로 바꾸도록 나눴다.
- hidden 섹션의 내부 메모는 hidden 토글 provenance와 분리했다. 메모만 바꾼 경우에는 hidden 값 자체를 보호하지 않고, 메모 텍스트만 별도 local state로 유지한다.
- 상세 상단에는 마지막 재생성 요청과 보호된 필드/갱신된 필드 요약을 함께 보여줘 reviewer가 preserve_user_edits 동작을 한 화면에서 확인할 수 있게 했다.

## Verification
- `pnpm task:next`
- `pnpm task:show -- APP-004C`
- `pnpm task:begin APP-004C`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-004C`
- `pnpm task:done APP-004C`

## Handoff
- 재생성은 아직 실제 API 호출이 아니라 mock suggestion을 client-local state에 적용하는 단계다. 이후 live regenerate endpoint가 생기면 현재 request contract와 preserve 로직을 서버 응답과 연결해야 한다.
- `hidden` 토글은 `userEdited.hidden`으로만 보호하고, 내부 메모는 별도 local note state로 유지한다. 메모까지 서버 persistence 대상으로 올릴지 여부는 후속 task에서 정하면 된다.
