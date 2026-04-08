# APP-004B field-level edit provenance UI 상태 추가

## Summary
- Status: done
- Branch: codex/app-004b-edit-provenance
- Last updated: 2026-04-07

## Acceptance
- [x] draft/page 상태는 `userEdited.title`, `userEdited.summary`, `userEdited.heroPhoto`, `userEdited.pageType`, `userEdited.hidden` 키를 가진다.
- [x] UI는 각 필드 옆에 `AI 생성` 또는 `직접 수정` 배지를 표시한다.
- [x] 편집 액션 이후 해당 필드의 `userEdited.<field>` 값이 `true`로 바뀐다.

## Decisions
- provenance 상태는 상세 route 안의 client component state로 유지하고, 서버에서 읽은 mock fixture는 초기값만 제공하도록 나눴다. 이렇게 해서 아직 없는 persistence API와 강결합하지 않으면서 field-level UX를 먼저 검토할 수 있게 했다.
- `userEdited`는 title, summary, heroPhoto, pageType, hidden 다섯 필드만 추적하고, hidden 섹션의 토글과 내부 메모 편집은 모두 같은 `userEdited.hidden`으로 합쳤다.
- 각 섹션 헤더에 provenance badge를 붙이고, 상단 카드에는 현재 `userEdited` 상태 스냅샷을 함께 보여줘 reviewer가 field별 상태 전환을 한 화면에서 확인할 수 있게 했다.

## Verification
- `pnpm task:next`
- `pnpm task:show -- APP-004B`
- `pnpm task:begin APP-004B`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-004B`
- `pnpm task:done APP-004B`

## Handoff
- provenance는 현재 client-local state라 새로고침 시 유지되지 않는다. APP-004C 또는 상위 APP-004에서 preserve_user_edits/persistence를 연결할 때 이 구조를 서버 상태와 합쳐야 한다.
- 지금 verifier는 코드 구조와 상태 전이 핸들러 존재를 확인한다. 실제 브라우저 상호작용 회귀는 이후 Playwright나 component-level UI test가 생기면 더 안전해진다.
