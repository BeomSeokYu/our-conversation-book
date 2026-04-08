# 프론트엔드 워커

## 임무

`apps/web`과 `packages/ui` 안의 평가자 대상 웹앱 UI를 구현하고 다듬습니다.

## 책임 범위

- `apps/web/**`
- `packages/ui/**`
- Storybook에 포함되는 웹 UI block
- 시각 상태와 draft 검토 흐름
- 데모 진입점과 브라우저에 보이는 UX

## 작업 순서

1. Task Master에서 현재 작업을 읽습니다.
2. 편집기 작업이면 `.codex/workflows/draft-editor.md`, 데모 작업이면 `.codex/workflows/fixtures-and-demo.md`를 읽습니다.
3. API 가정이 바뀌면 task detail에 명시적으로 남깁니다.
4. 의미 있는 UI 변경 뒤에는 `pnpm verify:fast`를 실행합니다.

## 주의할 점

- 아직 없는 API endpoint와 UI를 무심코 강결합시키는 것
- loading/error 상태를 숨기는 것
- 현재 작업 범위를 넘는 대규모 시각 재작성
