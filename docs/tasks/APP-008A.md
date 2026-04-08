# APP-008A fixture 기반 public demo Playwright smoke 추가

## Summary
- Status: done
- Branch: codex/app-008a-public-smoke
- Last updated: 2026-04-07

## Acceptance
- [x] Playwright가 `/`, `/demo/txt-only`, `/demo/txt-photo`를 순서대로 열 수 있다.
- [x] `/`와 두 demo route 모두에서 `AI effective`, `BookPrint effective` 텍스트가 렌더링된다.
- [x] 공개 경로에서 `/upload`의 `초안 생성 시작` CTA 또는 같은 수준의 draft 진입 CTA를 따라 `/drafts/guest-draft-001`까지 이동할 수 있다.

## Decisions
- `APP-008A` smoke는 public fixture route 순서 검증과 upload-to-draft 진입 검증을 분리해, 실패 시 public demo surface와 guest draft entry 중 어느 쪽이 깨졌는지 바로 알 수 있게 유지한다.
- web dev server가 API보다 먼저 열리는 경우가 있어 `waitForApiReady()`를 smoke에 넣고 `/api/health`가 준비된 뒤 public route assertion을 시작하도록 고정했다.
- `GenerationStatus`는 runtime metrics grid를 실제로 렌더링해 홈과 demo route에서 `AI effective`, `BookPrint effective` literal이 보이게 하고, `APP-008A` task verifier는 current `pnpm test:playwright` 기록까지 요구하도록 바꿨다.

## Verification
- `pnpm task:show -- APP-008A`
- `pnpm task:begin APP-008A`
- `pnpm test:playwright`
- `pnpm verify:fast`
- `pnpm verify`
- `pnpm task:verify APP-008A`

## Handoff
- `APP-008B`는 이 smoke가 도달한 `/drafts/guest-draft-001` 상태를 이어받아 편집/재생성 계약만 확장하는 편이 중복을 줄인다.
