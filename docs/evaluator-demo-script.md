# Evaluator Demo Script

이 문서는 현재 브라우저 smoke 기준 walkthrough만 짧게 정리합니다. 자세한 route/API/env는 [README.md](README.md)를 우선 기준으로 봅니다.

## Browser Flow

1. 홈
   - `/`
   - 서비스 홈이 열리고 `책 만들기`, `주문 조회` 링크가 보이는지 확인합니다.
2. 업로드와 페이지 확인
   - `/upload`
   - 대화 파일과 사진을 넣고 `페이지 확인`으로 `/page-review`까지 이동합니다.
3. 책 생성 작업
   - `/page-review`
   - `대화책 생성 시작`으로 `/drafts/job_*`까지 이동합니다.
4. 주문 전 확인
   - `/order/preflight?job=...`
   - 비회원 단계에서는 배송지와 예상 금액 확인까지만 가능하고, 주문 요청은 로그인 후 이어집니다.
5. 로그인
   - `/account/login`
   - 아래 demo 계정으로 로그인하거나 `데모 계정으로 로그인` 버튼을 사용합니다.
6. 회원 주문 요청
   - 다시 `/order/preflight?job=...`
   - `주문 요청 접수`를 실행하고 `주문 완료` 배너를 확인합니다.
7. 주문 확인
   - `/orders/lookup`
   - 로그인한 계정의 주문 목록과 상태 안내가 보이는지 확인합니다.

## Demo Account

```text
email: member@example.com
password: pass1234
```

## Compatibility API

현재 브라우저 surface는 member-only 주문 확인으로 정리되어 있지만, backend에는 compatibility lookup API가 남아 있습니다.

- endpoint: `POST /api/orders/lookup`
- sample:

```text
orderNumber: GUEST-LEGACY-001
lookupCode: LOOKUP-123456
```

이 값은 UI walkthrough보다 backend compatibility 확인용 샘플입니다.
