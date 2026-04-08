# 우리의 대화책

카카오톡 대화와 사진을 업로드하면 날짜별 장면을 정리해 한 권의 책 초안으로 만들고, SweetBook Book Print API로 주문까지 이어지는 웹 애플리케이션입니다.

## 서비스 소개

### 누구를 위한 서비스인가

- 연인, 가족, 친구와의 카카오톡 대화를 책으로 남기고 싶은 사용자
- 사진이 적어도 대화 자체를 추억으로 기록하고 싶은 사용자

### 주요 기능

- 카카오톡 TXT/CSV 내보내기 파일 업로드
- 선택적 사진 업로드와 날짜 기반 장면 매칭
- AI live 또는 heuristic/mock fallback 기반 페이지 초안 생성
- 초안 검토, 페이지 구성 확인, 책 생성 작업 실행
- SweetBook `Books API` 조립 흐름 연동
  - book 생성
  - 사진 업로드
  - 표지 적용
  - 내지 추가
  - 최종화
- SweetBook `Orders API` 연동
  - 예상 금액 조회
  - 주문 생성
  - 주문 상태 확인
- 비회원 시작, 회원 로그인 후 주문 이어가기

## 데모 데이터

레포에는 evaluator가 바로 확인할 수 있도록 synthetic sample 데이터를 포함했습니다.

- 채팅 샘플: [sample/kakao-chat-sample.txt](/Users/beomseok/dev/GitRepo/our-conversation-book/sample/kakao-chat-sample.txt)
- CSV 샘플: [sample/kakao-chat-sample.csv](/Users/beomseok/dev/GitRepo/our-conversation-book/sample/kakao-chat-sample.csv)
- 사진 샘플 1: [sample/kakao-photo-sample-2025-03-05.jpg](/Users/beomseok/dev/GitRepo/our-conversation-book/sample/kakao-photo-sample-2025-03-05.jpg)
- 사진 샘플 2: [sample/kakao-photo-sample-2025-03-12.jpg](/Users/beomseok/dev/GitRepo/our-conversation-book/sample/kakao-photo-sample-2025-03-12.jpg)

샘플 채팅은 날짜별 대화량이 고르게 분포되지 않도록 구성했습니다.

사진 샘플의 EXIF 날짜는 실제 채팅에 등장하는 날짜와 맞춰 두었습니다.

자세한 설명은 [sample/README.md](/Users/beomseok/dev/GitRepo/our-conversation-book/sample/README.md)에서 확인할 수 있습니다.

## 실행 방법

DB가 필요한 구조라 evaluator 기준 기본 실행 경로는 `docker compose`를 권장합니다. Docker만 설치되어 있으면 웹, API, PostgreSQL을 한 번에 올릴 수 있어서 README만 보고 재현하기 가장 쉽습니다.

### 1. 가장 빠른 실행

이 저장소를 이미 내려받은 상태라면, repo root에서 아래 두 줄만 실행하면 됩니다.

```bash
# .env에 OPENAI_API_KEY, BOOKPRINT_API_KEY 설정
cp .env.example .env
docker compose up --build
```

### 2. 처음부터 clone 하는 경우

Public GitHub 저장소 URL이 준비되면 아래 블록도 그대로 실행할 수 있습니다.

```bash
git clone <YOUR_PUBLIC_GITHUB_URL>
cd our-conversation-book
cp .env.example .env
docker compose up --build
```

### 3. 환경변수 설정

기본적으로 `.env.example`의 값만으로도 앱은 실행됩니다.

선택 입력이지만 입력 권장:

- `OPENAI_API_KEY`
  - 넣으면 live AI planner를 사용합니다.
  - 비워두면 heuristic/mock fallback으로 동작합니다.
- `BOOKPRINT_API_KEY`
  - 넣으면 SweetBook sandbox/live 호출을 실제로 수행합니다.
  - 비워두면 demo mode로 동작합니다.

기본값:

- `BOOKPRINT_API_ENV=sandbox`
- `AI_MODE=auto`
- `BOOKPRINT_MODE=auto`

즉 키가 없더라도 evaluator는 업로드, 초안 생성, 페이지 확인, 주문 전 확인 흐름을 로컬에서 바로 볼 수 있습니다.

실행 후 접속:

- Web: [http://localhost:3000](http://localhost:3000)
- API health: [http://localhost:4000/api/health](http://localhost:4000/api/health)

### 4. 빠른 확인 순서

1. 홈 화면에서 서비스 소개를 확인합니다.
2. `/upload`에서 sample 채팅 파일과 사진을 업로드합니다.
3. `/page-review`에서 자동 생성된 페이지 계획을 확인합니다.
4. 책 생성을 시작하고 `/drafts/[jobId]`에서 조립 결과를 확인합니다.
5. `/order/preflight`에서 finalization 및 예상 금액 흐름을 확인합니다.
6. 로그인 후 주문 생성 및 `/orders/lookup` 조회 흐름을 확인합니다.

### 5. 선택: 로컬 개발 모드

Docker Compose 대신 로컬 개발 모드로 실행하려면:

```bash
pnpm bootstrap:agent
pnpm dev
```

검증 명령:

```bash
pnpm verify:fast
pnpm smoke
pnpm verify
pnpm smoke:compose
pnpm test:playwright
```

## 주요 화면

- `/`
  - 서비스 랜딩 페이지
- `/upload`
  - 카카오톡 TXT/CSV와 사진 업로드
- `/page-review`
  - 장면별 페이지 계획 검토
- `/drafts/[draftId]`
  - 생성된 책 초안과 조립 상태 확인
- `/order/preflight`
  - finalization, 예상 금액, 주문 전 확인
- `/orders/lookup`
  - 회원 주문 조회 및 주문 상태 확인
- `/account/login`
  - 로그인
- `/account/signup`
  - 회원가입

## 사용한 Book Print API 목록

현재 구현에서 직접 사용하는 SweetBook Book Print API 엔드포인트는 아래와 같습니다.

| API | 용도 |
| --- | --- |
| `POST /books` | 새 책 draft 생성 |
| `POST /books/{bookUid}/photos` | 업로드한 사진을 책 자산으로 등록 |
| `POST /books/{bookUid}/cover` | 표지 템플릿과 표지 파라미터 적용 |
| `POST /books/{bookUid}/contents` | 내지 페이지를 순차적으로 추가 |
| `POST /books/{bookUid}/finalization` | 책을 finalization 상태로 전환 |
| `POST /orders/estimate` | 배송지 기준 예상 금액 계산 |
| `POST /orders` | 주문 생성 |
| `PATCH /orders/{orderUid}/shipping` | 주문 후 배송 정보 수정 |
| `POST /orders/{orderUid}/cancel` | 주문 취소 |

지원/운영 확인용으로 별도 구현한 엔드포인트:

| API | 용도 |
| --- | --- |
| `GET /credits` | sandbox/live 크레딧 잔액 확인 |
| `GET /credits/transactions` | 크레딧 내역 조회 |
| `POST /credits/sandbox/charge` | sandbox 크레딧 충전 |
| `POST /credits/sandbox/deduct` | sandbox 크레딧 차감 |
| `GET /webhooks/config` | webhook 설정 조회 |
| `PUT /webhooks/config` | webhook 설정 등록/수정 |
| `DELETE /webhooks/config` | webhook 설정 삭제 |
| `POST /webhooks/test` | webhook 테스트 전송 |
| `GET /webhooks/deliveries` | webhook delivery 로그 조회 |

## 앱 내부 API

주요 내부 API:

- `GET /api/health`
- `POST /api/uploads/kakao/preview`
- `POST /api/book-creation-jobs`
- `GET /api/book-creation-jobs/:jobId`
- `POST /api/order-actions/books`
- `POST /api/order-actions/books/photos`
- `POST /api/order-actions/books/cover`
- `POST /api/order-actions/books/contents`
- `POST /api/order-actions/books/finalize`
- `POST /api/order-actions/estimates`
- `POST /api/order-actions/orders`
- `POST /api/orders/lookup`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/account/orders`

## AI 도구 사용 내역

| AI 도구 | 활용 내용 |
| --- | --- |
| Codex | Next.js/NestJS 구현, fixture 정리, 타입 오류 수정, 테스트와 README 정리 |
| Task Master AI | 작업 분해, acceptance criteria 추적, 검증 흐름 관리 |
| OpenAI API | 런타임에서 대화 요약과 페이지 계획을 live mode로 생성할 때 사용 |

## 설계 의도

### 왜 이 서비스를 선택했는가

`우리의 대화책`은 사진이 많지 않아도 책이 만들어질 수 있는 주제를 선택했습니다. SweetBook API의 결과물이 “포토북”에만 머무르지 않고, 실제 관계의 시간 흐름을 담는 책으로 확장될 수 있다는 점을 보여주고 싶었습니다.

또한 evaluator가 API 호출만 보는 것이 아니라 “최종 사용자가 실제로 쓸 수 있는 웹앱”을 확인할 수 있도록, 업로드부터 초안 검토와 주문 전 확인까지 이어지는 사용자 흐름을 명확하게 구성했습니다.

### 비즈니스 가능성

- 커플, 가족, 친구 사이의 메신저 기록을 책으로 남기는 수요가 있을 것으로 예상합니다.
- 단순히 카카오톡 대화 내보내기 자체로 상품 가치를 만들 수 있어 진입장벽이 낮습니다.

### 더 시간이 있었다면 추가하고 싶은 기능

- 카카오톡 외 다른 메신저 포맷 지원
- 페이지별 수동 편집 고도화
- 템플릿 선택과 템플릿 미리보기 강화
- 실제 주문 히스토리와 webhook 기반 상태 동기화 고도화
- Storybook과 Playwright 시나리오 확장

