# APP-008B draft 편집과 preserve_user_edits Playwright smoke 추가

## Summary
- Status: done
- Branch: codex/app-008b-draft-smoke
- Last updated: 2026-04-07

## Acceptance
- [x] smoke가 `/drafts/guest-draft-001`에서 허용된 편집 필드 중 최소 1개(예: title)를 실제로 수정한다.
- [x] smoke가 `재생성` 액션과 `preserveUserEdits: true` 계약, `Last regeneration` 요약을 확인한다.
- [x] 직접 수정한 필드가 재생성 후에도 유지되고, 직접 수정하지 않은 필드 중 최소 1개가 새 제안으로 바뀌는지를 브라우저 경로로 검증한다.

## Decisions
- `APP-008B` smoke는 `/drafts/guest-draft-001`로 직접 진입하는 dedicated spec으로 분리하고, `title`만 실제로 수정해 `summary`/`hidden`의 fixture-level provenance와 충돌하지 않게 유지했다.
- 직접 수정 유지 여부는 `초안 제목` input value로 확인하고, untouched field 갱신 여부는 radio 기반 `pageType`이 `사진 중심 페이지`에서 `챕터 하이라이트`로 바뀌는지로 검증해 브라우저 assertion을 단순화했다.
- `Last regeneration` 요약은 현재 fixture가 내놓는 `보호된 필드: title, summary, hidden` / `새 제안 적용: heroPhoto, pageType`를 그대로 고정해 `preserveUserEdits: true` 계약이 깨지면 smoke와 verifier가 함께 실패하게 했다.

## Verification
- `pnpm task:show -- APP-008B`
- `pnpm task:begin APP-008B`
- `pnpm exec playwright test tests/playwright/draft-smoke.spec.ts`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm test:playwright`
- `pnpm task:verify APP-008B`

## Handoff
- `APP-008C`와 parent `APP-008`에서는 이 draft smoke를 public/member/guest revisit smoke와 함께 한 세트로 재조합해야 하므로, 지금 고정한 regeneration summary 문구와 selector를 통합 smoke에서도 재사용하는 편이 안전하다.
