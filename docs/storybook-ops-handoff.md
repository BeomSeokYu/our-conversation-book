# Storybook And Ops Handoff

이 문서는 현재 코드 기준으로 Storybook에서 직접 리뷰할 block과 운영 메모만 남깁니다. 기본 제품 설명은 [README.md](README.md)를 우선 기준으로 봅니다.

## Storybook Review Path

실행 명령:

```bash
pnpm --filter web storybook
```

review 대상 block:

- `upload block`
  - story: `Blocks/UploadDropzone`
  - file: `apps/web/src/stories/upload-block.stories.tsx`
- `draft card`
  - story: `Blocks/DraftCard`
  - file: `apps/web/src/stories/draft-card.stories.tsx`
- `draft page editor`
  - story: `Blocks/DraftPageEditor`
  - file: `apps/web/src/stories/draft-page-editor.stories.tsx`
- `account history card`
  - story: `Blocks/MemberOrderHistoryPanel`
  - file: `apps/web/src/stories/account-history-card.stories.tsx`
- `order lookup form`
  - current runtime에서는 직접 쓰지 않는 design/reference block
  - story: `Blocks/OrderLookupForm`
  - file: `apps/web/src/stories/order-lookup-form.stories.tsx`

## Route Coverage Map

- public route coverage
  - `/`
  - `/upload`
  - `/page-review`
  - `/drafts/[id]`
  - `/order/preflight`
  - `/orders/lookup`
- member route coverage
  - `/account/login`

## Customer Support Notes

guest draft 재방문 제한:

- 비회원 draft 재방문은 같은 브라우저 세션 안의 주문 전 흐름을 전제로 합니다.
- guest는 `/upload` -> `/drafts/guest-draft-001` -> `/order/preflight`까지 이어지는 현재 세션 경로를 기준으로 안내합니다.

compatibility lookup 입력값:

- `orderNumber: GUEST-LEGACY-001`
- `lookupCode: LOOKUP-123456`
  브라우저 주요 흐름이 아니라 backend compatibility 확인용 샘플입니다.

member history 범위:

- member login demo 계정은 `member@example.com` / `pass1234`입니다.
- member revisit path는 `/orders/lookup` 범위를 기준으로 안내합니다.
- 주문 확인 화면은 customer-facing summary만 다시 보여주고 내부 운영 상태나 raw source는 직접 노출하지 않습니다.
