> [!IMPORTANT]
> 이 PRD는 초기 planning 문서입니다.
> 현재 코드 기준 source of truth는 [README.md](README.md), [docs/evaluator-demo-script.md](docs/evaluator-demo-script.md), [docs/storybook-ops-handoff.md](docs/storybook-ops-handoff.md), [docs/sweetbook-source-of-truth.md](docs/sweetbook-source-of-truth.md)입니다.
> 아래 내용에는 이미 삭제되었거나 축소된 `/demo/*`, `/account/books`, guest lookup-first 흐름 같은 과거 계획이 섞여 있을 수 있습니다.

<context>
# 제품 개요

## 제품명
카카오톡 대화 회고록

## 한 줄 설명
카카오톡 대화 내보내기 파일(txt 또는 csv, 플랫폼별 포맷 차이 포함)과 선택적 사진 업로드를 바탕으로, 대화의 시간 흐름을 책 초안으로 정리하고 검토한 뒤 필요하면 실제 인쇄 주문까지 이어주는 대화 회고록 서비스.

## 문제 정의

커플, 부부, 가족처럼 관계의 기록을 오래 남기고 싶은 사용자는 사진만으로는 담기지 않는 `대화의 시간 흐름`을 보존하고 싶어 한다.  
하지만 실제로는 다음과 같은 문제 때문에 책 형태로 남기기 어렵다.

- 원천 데이터는 사진, 메신저 대화, 짧은 메모처럼 비정형 형태로 흩어져 있다.
- 책 형태로 편집 가능한 구조로 바꾸려면 에디토리얼 수작업이 많이 든다.
- 중요한 대화는 보존하고 긴 흐름은 정리하는 식의 균형 잡힌 편집이 어렵다.
- 인쇄 가능한 결과물까지 연결하려면 초안 생성, 수정, 주문 흐름을 한 제품 안에서 다뤄야 한다.

이 제품은 하나의 웹앱 안에서 사용자의 카카오톡 대화 내보내기 파일(txt 또는 csv)과 선택적 사진 업로드만으로 대화 회고록 초안을 생성하고 편집한 뒤 실제 인쇄 주문까지 연결할 수 있는 흐름을 제공한다. 고객은 비회원으로도 제작과 주문을 진행할 수 있고, 회원은 로그인 후 자신이 만든 책과 주문 이력을 다시 볼 수 있다. 내부용 운영 도구는 이번 MVP의 핵심 사용자 흐름에서 분리하고, 민감한 내부 데이터는 고객 화면에 노출하지 않는다.

## 타깃 고객

### 1. 1차 사용자: 대화를 책으로 남기고 싶은 최종 고객

- 커플, 부부, 가족
- 특정 기간의 대화와 추억을 책으로 남기고 싶은 고객
- 사진이 많지 않아도 관계의 기록을 남기고 싶은 고객

### 2. 2차 보조 사용자: 데모와 재방문 흐름을 확인하는 사람

- 평가자
- 내부 팀
- 재방문이 필요한 회원 고객

## 역할 정의

### `guest_customer`

- 로그인 없이 공개 사용자 영역에서 demo 선택, txt/photo 업로드, draft 검토, 주문까지 수행한다.
- 주문 전 draft 재방문은 같은 브라우저/기기 세션 안에서만 지원한다.
- 주문 후에는 `orderNumber + lookupCode`로 주문 상태를 다시 확인할 수 있다.
- raw source 원문과 내부 상태는 직접 보지 않는다.

### `member_customer`

- 이메일+비밀번호로 로그인한다.
- 공개 사용자 흐름을 그대로 사용하면서, 생성한 책과 주문 이력을 계정 기준으로 다시 볼 수 있다.
- 재방문 시 `내 책`, `내 주문` 히스토리를 통해 기존 작업/주문을 이어서 확인한다.

## 핵심 가치 제안

### 평가/재방문 관점

- 라이브 키 없이도 txt-only, txt-plus-photo 두 데모를 안정적으로 시연할 수 있다.
- 고객 업로드부터 초안 생성, 편집, 주문, 주문 조회까지 하나의 흐름을 검증할 수 있다.
- 회원 고객은 같은 앱 안에서 과거 책과 주문 이력을 다시 확인할 수 있다.

### 최종 고객 관점

- 카카오톡 대화와 사진만으로 책 초안을 빠르게 만들 수 있다.
- 중요한 대화는 그대로 남기고, 긴 흐름은 읽기 좋게 정리된 형태로 받을 수 있다.
- 사진이 적더라도 관계의 기록을 책으로 남길 수 있다.

## 제품 원칙

- 이 제품은 단순 포토북이 아니라 `대화의 시간 흐름을 책으로 엮는 서비스`여야 한다.
- 사진이 많으면 추억 앨범처럼 보이고, 사진이 적어도 대화 회고록으로 성립해야 한다.
- 고객은 완성본이 아니라 `수정 가능한 초안`부터 받아야 한다.
- 비회원은 로그인 없이도 제작과 주문을 시작할 수 있어야 한다.
- 회원 로그인은 히스토리와 재방문 편의를 위한 선택적 경로여야 한다.
- 평가자와 내부 팀은 라이브 API 키 없이도 데모와 QA 용도로 제품 경험을 시연할 수 있어야 한다.
- 기본 실행 경험은 `AI mock + BOOKPRINT demo`이며, live 호출은 명시적 사용자 액션에서만 허용한다.
- raw source와 내부 상태는 고객 영역에 노출하지 않는다.

## 제출 범위와 후속 범위

### 제출 범위

- 하나의 Next.js 웹앱 안에 공개 사용자 영역과 회원 히스토리 영역이 함께 존재한다.
- 비회원은 로그인 없이 draft 생성, 수정, 주문까지 수행할 수 있다.
- 비회원 주문 조회는 `orderNumber + lookupCode` 조합으로 수행한다.
- 회원은 이메일+비밀번호로 로그인하고 `내 책`, `내 주문` 이력을 확인할 수 있다.
- draft는 DB에 영속 저장되며, 원본 txt와 사진, 구조화 메시지, episode, draft/page 수정 상태를 함께 보존한다.
- draft 재생성은 `preserve_user_edits` 정책으로 동작해 직접 수정한 필드는 덮어쓰지 않는다.
- 기본 경로는 demo-first이고, 키가 있으면 같은 흐름에서 실제 Books API와 Orders API를 호출할 수 있어야 한다.
- 디자인 시스템은 `packages/ui + shadcn/ui + Storybook(core blocks)`를 공식 구현 기준으로 삼는다.

### 후속 범위

- 내부 운영 도구 / 운영 콘솔
- 멀티테넌시
- 파트너별 브랜딩과 정산
- 복수 운영자 조직 관리
- 비회원 draft의 교차 기기 복구
- 자동 삭제/보존 주기 관리 도구

# 핵심 기능

## 1. 대화 업로드와 입력 수집

### 기능 설명

최종 고객은 카카오톡 대화 내보내기 파일(txt 또는 csv)을 업로드하고, 선택적으로 사진을 함께 업로드한다.

### 중요한 이유

- 제품의 차별화 포인트는 대화 자체를 입력 원천으로 삼는 데 있다.
- 사진이 없어도 상품이 성립해야 하므로 카카오톡 내보내기 파일 업로드는 필수 입력이다.

### 상위 동작 방식

- 카카오톡 내보내기 파일(txt/csv) 업로드는 필수
- 사진 업로드는 선택
- 업로드 직후 시스템은 파일 파싱 준비 상태를 반환한다
- 데모 모드에서는 fixture 입력으로 즉시 시작할 수 있다

## 2. 대화 파싱과 episode 생성

### 기능 설명

시스템은 카카오톡 내보내기 txt/csv 를 구조화된 메시지로 파싱하고, 날짜 및 대화 흐름 단위로 episode를 생성한다.

### 중요한 이유

- 책 단위 콘텐츠는 원문 메시지 나열만으로는 품질이 낮다.
- 실제 내지 구성은 날짜 기반이되, 사건 단위의 묶음이 필요하다.

### 상위 동작 방식

- 메시지를 날짜 기준으로 그룹핑한다
- 같은 날짜라도 대화 간격이 크면 별도 episode로 분리할 수 있다
- 같은 날짜의 사진이 있으면 우선 매칭한다

## 3. 책 초안 콘텐츠 생성

### 기능 설명

각 episode에 대해 제목, 본문 요약, 중요 대화 인용, 대표 이미지 후보를 생성해 책 초안에 필요한 콘텐츠 단위를 만든다.

### 중요한 이유

- 고객은 raw 데이터가 아니라 읽을 수 있는 초안을 원한다.
- 중요한 대화의 감정은 보존하면서도, 긴 흐름은 책답게 정리돼야 한다.

### 상위 동작 방식

- 중요한 대화는 일부 직접 인용
- 일반 흐름은 산문형 요약
- 대표 이미지 유무에 따라 페이지 유형을 결정
- 긴 episode는 1페이지 이상으로 확장 가능

## 4. 템플릿 기반 페이지 계획과 책 생성

### 기능 설명

시스템은 템플릿 규칙에 따라 표지, 텍스트 페이지, 사진 포함 페이지, 갤러리 페이지를 조합해 책 초안을 만든다.

### 중요한 이유

- 고객 가치가 책이라는 결과물에 있으므로, 콘텐츠를 실제 인쇄 가능한 구조로 바꿔야 한다.
- 비회원도 즉시 주문 흐름까지 갈 수 있어야 하고, 회원은 결과를 계정 기준으로 다시 볼 수 있어야 한다.

### 상위 동작 방식

- 대표 사진이 없으면 텍스트 중심 페이지 사용
- 대표 사진이 있으면 사진+텍스트 페이지 사용
- 추가 사진이 충분하면 갤러리 페이지 추가
- 표지는 업로드 사진 재사용 또는 deterministic cover 이미지 생성

## 5. draft 검토 및 편집

### 기능 설명

최종 고객은 생성된 draft를 검토하고 허용된 범위 안에서 수정할 수 있다.

### 중요한 이유

- 개인화 상품은 자동 생성만으로 주문 전환이 높지 않다.
- 고객은 결과물을 “내 이야기”로 느끼기 위해 최소한의 수정권을 원한다.

### 상위 동작 방식

- 수정 가능한 항목
  - 제목
  - 요약
  - 대표 사진
  - 페이지 타입 전환
  - 페이지 숨김
- 수정 불가 항목
  - 페이지 순서 변경
  - 수동 병합
  - 수동 분할
- draft 재생성 정책은 `preserve_user_edits`로 고정한다.
- 재생성을 실행하면 직접 수정한 필드는 유지하고, AI가 생성한 필드와 잠금 해제된 필드만 다시 계산한다.
- draft/page에는 어떤 필드가 직접 수정되었는지 추적 가능한 편집 provenance가 남아야 한다.

## 6. 주문 전환

### 기능 설명

검토가 끝난 draft는 finalize, estimate, order create 순서로 실제 주문 흐름에 진입한다.

### 중요한 이유

- 이 제품의 가치는 단순 초안 생성이 아니라 주문 연결과 재확인 경로까지 포함해야 완성된다.
- 비회원과 회원 모두 주문 이후 자신의 상태를 다시 확인할 수 있어야 한다.

### 상위 동작 방식

- draft 생성
- 고객 수정
- finalization
- estimate
- order create
- 주문 직후 비회원 조회용 `orderNumber + lookupCode`를 발급한다.
- 로그인한 회원의 주문은 계정 이력에도 연결된다.

## 7. 데모/샌드박스 운영 모드

### 기능 설명

라이브 키가 없어도 평가자, 내부 팀, 향후 회원/비회원 고객 흐름을 시연하고 검증할 수 있도록 데모/샌드박스 모드를 제공한다.

### 중요한 이유

- 평가, 데모, QA, 온보딩 상황에서 항상 라이브 키를 사용할 수는 없다.
- 제품 가치를 빠르게 보여주려면 fixture 기반 경로가 필요하다.

### 상위 동작 방식

- AI는 live / mock 이중 모드
- Book Print 연동은 live / demo 이중 모드
- txt-only demo와 txt+photo demo를 모두 제공
- 레포에는 synthetic Kakao export fixture(txt/csv 대응 가능), photo fixture, mock summary JSON, mock page plan JSON이 포함되어야 한다
- web과 API는 같은 fixture ID를 기준으로 두 데모 진입점을 노출해야 한다
- 라이브 키가 없어도 같은 fixture에서 같은 draft/page 결과가 반복 가능해야 한다

## 8. 회원 히스토리와 비회원 주문 조회

### 기능 설명

회원은 로그인 후 자신이 만든 책과 주문 이력을 다시 보고, 비회원은 주문번호와 조회코드로 주문 상태를 다시 확인한다.

### 중요한 이유

- 비회원 즉시 주문 경험을 유지하면서도, 주문 이후 확인 경로가 필요하다.
- 저장과 재방문이 필요한 고객에게는 최소한의 계정 기반 히스토리가 필요하다.
- raw source와 내부 운영 정보는 고객 히스토리 화면과 분리돼야 한다.

### 상위 동작 방식

- 회원 로그인 화면은 `/account/login`에 둔다.
- 회원 히스토리 화면은 `/account/books`, `/account/orders` 아래에서 동작한다.
- 비회원 주문 조회는 `/orders/lookup`에서 `orderNumber + lookupCode`로 수행한다.
- 비회원 draft 재방문은 같은 브라우저/기기 세션에서만 지원한다.
</context>
<PRD>
# 기술 아키텍처

## 시스템 구성

### 1. Web App

- 역할: 같은 Next.js 앱 안에서 공개 고객 영역과 회원 히스토리 영역을 함께 제공
- 기술 기준: Next.js
- 라우팅 계약
  - 공개 고객 영역: `/`, `/demo/*`, `/upload`, `/drafts/[id]`, `/order/preflight`, `/orders/lookup`
  - 회원 영역: `/account/login`, `/account/books`, `/account/orders`
- 주요 화면
  - 데모 진입 화면
  - 업로드 화면
  - draft 검토 화면
  - 주문 직전 확인 화면
  - 비회원 주문 조회 화면
  - 회원 로그인 화면
  - 내 책 화면
  - 내 주문 화면

### 2. API Server

- 역할: 업로드 처리, 파싱, episode 생성, draft/book 생성, 고객 인증, guest/member ownership 관리, Book Print API 호출, AI/Book Print 모드 분기
- 기술 기준: NestJS
- 주요 책임
  - 파일 수신과 검증
  - 대화 파싱
  - 사진 매칭
  - raw source와 파생 데이터 영속 저장
  - draft 저장 및 수정 반영
  - draft 재생성과 field edit provenance 유지
  - customer login/session 처리
  - guest session 및 ownership 처리
  - effective mode resolution
  - member history read models
  - guest order lookup 응답
  - finalization / estimate / order orchestration

### 3. Database

- 역할: 대화 원문, 구조화 메시지, episode 구조, 사진 매칭 결과, draft/page 수정 상태, customer session, guest session, order lookup secret 저장
- 기술 기준: PostgreSQL + Prisma

### 4. AI Layer

- 역할: 제목/요약/핵심 대화/페이지 계획 생성
- 구현 원칙
  - live provider 기본값은 `OpenAI`
  - `LiveAiSummarizer`
  - `MockAiSummarizer`
  - 동일 인터페이스 유지

### 5. Book Print Integration Layer

- 역할: 책 생성과 주문 생성
- 구현 원칙
  - `LiveBookPrintClient`와 `DemoBookPrintClient`는 동일한 입출력 계약을 유지한다
  - live 호출은 명시적 액션에서만 수행한다
- 필수 사용 API
  - Books API
  - Orders API
- 선택 사용 가능 API
  - Templates
  - BookSpecs
  - Credits

### 6. Auth & Session Layer

- 역할: 회원 로그인, 세션 유지, member history 접근 제어, guest session 경계 제공
- 구현 원칙
  - 회원 인증은 이메일+비밀번호 흐름을 가진다
  - guest draft 재방문은 같은 브라우저/기기 세션에 한정한다
  - guest 주문 조회는 `orderNumber + lookupCode`를 사용한다
  - customer session은 서버가 검증 가능한 형태로 저장한다

### 7. UI System Layer

- 역할: 웹앱 전체의 공용 UI 컴포넌트, 패턴, 시각 규칙 제공
- 구현 원칙
  - `packages/ui`를 공식 컴포넌트 레이어로 사용한다
  - `shadcn/ui`를 기본 조립 시스템으로 사용한다
  - `Storybook`은 핵심 block만 문서화하고 검증한다
  - Storybook 범위는 demo selector, upload block, draft card/page editor, account history cards, order lookup form으로 제한한다

## 주요 데이터 모델

### ConversationSource

- 업로드된 원본 txt 메타데이터
- raw txt 본문 또는 이에 준하는 저장 참조
- 업로드 시각
- 파싱 상태
- source text 보존 여부
- owner draft
- 생성 주체 역할 (`guest_customer` 또는 `member_customer`)

### ConversationMessage

- 발화자
- 발화 시각
- 원문
- 시스템 메시지 여부
- 연결된 source 식별자

### PhotoAsset

- 업로드 경로
- 촬영 시각
- 매칭 후보 날짜
- 대표 사진 여부
- owner draft

### Episode

- 날짜 또는 날짜 범위
- episode 제목 후보
- 중요 대화 묶음
- 요약 텍스트
- 대표 사진
- 페이지 수 추정치
- source 및 draft 연결 정보

### DraftBook

- 템플릿
- 표지 정보
- 페이지 목록
- 수정 가능 상태
- finalization 상태
- owner type (`guest` 또는 `member`)
- customer account 또는 guest session 연결 정보
- regeneration policy (`preserve_user_edits`)
- effective AI mode
- effective Book Print mode
- raw source / parsed artifact 연결 정보

### DraftPage

- 페이지 타입
- title
- diaryText
- date
- photo slots
- hidden 여부
- field-level `userEdited` 또는 동등한 provenance 정보
- 마지막 편집 주체 (`guest_customer` 또는 `member_customer`)

### CustomerAccount

- 로그인 이메일
- 비밀번호 해시
- 생성 시각
- 계정이 소유한 draft/book 목록
- 계정이 소유한 주문 목록

### CustomerSession

- customer account 식별자
- 로그인 시각
- 만료 시각
- 세션 검증 정보

### GuestSession

- 브라우저/기기 기준 guest 식별자
- draft 소유 연결 정보
- guest 주문 소유 연결 정보

### BookOrder

- orderNumber
- lookupCodeHash
- 주문 상태
- 연결된 draft/book
- owner type (`guest` 또는 `member`)
- customer account 또는 guest session 연결 정보

## API 및 응답 계약

### 공통 런타임 상태

- 공개 응답과 회원 응답은 필요할 때 아래 값을 포함한다
  - `effectiveAiMode`
  - `effectiveBookPrintMode`
  - `regenerationPolicy`

### 회원 인증

- `POST /api/account/register`
- `POST /api/account/login`
- `POST /api/account/logout`
- `GET /api/account/session`
- 회원 세션이 없는 경우 `/api/account/books`, `/api/account/orders`는 접근할 수 없다

### 회원 히스토리

- `GET /api/account/books`
- `GET /api/account/orders`
- 회원은 자신이 소유한 draft/book과 주문 요약만 볼 수 있다

### 비회원 주문 조회

- `POST /api/orders/lookup`
- 입력값은 `orderNumber + lookupCode`
- guest 조회는 주문 이후 상태 확인만 다루고, pre-order draft 복구에는 사용하지 않는다

### 드래프트 재생성

- 재생성 요청은 기존 draft를 기준으로 동작한다
- `userEdited=true`인 필드는 유지한다
- AI 생성 필드와 잠금 해제된 필드만 다시 계산한다

### 비고객 전용 내부 리소스

- raw source 원문
- internal-only runtime 상태
- 내부 주문 모니터링 정보
- 이 리소스들은 customer/guest/member 공개 API 범위 밖으로 둔다

## 디자인 시스템 계약

- `packages/ui`는 웹앱의 공식 공용 컴포넌트 레이어다
- `shadcn/ui`는 버튼, 입력, 시트, 다이얼로그 등 기본 UI 조립 시스템으로 사용한다
- `Storybook`은 핵심 block만 관리한다
- core blocks 범위
  - demo selector
  - txt/photo upload block
  - draft card
  - draft page editor
  - account history cards
  - order lookup form

## 페이지 타입 규칙

### 텍스트 중심 페이지

- 대표 사진이 없을 때 사용
- 템플릿 필드
  - date
  - title
  - diaryText

### 사진 + 텍스트 페이지

- 대표 사진이 있을 때 사용
- 템플릿 필드
  - photo1
  - date
  - title
  - diaryText

### 갤러리 페이지

- 추가 사진이 충분할 때 보조적으로 사용
- 템플릿 필드
  - date
  - collagePhotos

## 표지 규칙

- 사용자가 사진을 업로드한 경우 대표 사진 1장을 front/back 재사용 가능
- 사진이 없으면 deterministic cover 이미지를 생성
- 서로 다른 2장의 사진을 강제하지 않음

## 운영 모드

### AI 모드

- `AI_MODE=auto`
- `AI_MODE=live`
- `AI_MODE=mock`
- `auto`는 API 서버가 판정하며, `OPENAI_API_KEY`가 있으면 `live`, 없으면 `mock`으로 해석한다
- `mock`은 fixture 기반의 deterministic 응답을 반환한다
- web은 환경변수만으로 추정하지 않고 API가 계산한 effective mode를 표시한다

### Book Print 모드

- `BOOKPRINT_MODE=auto`
- `BOOKPRINT_MODE=live`
- `BOOKPRINT_MODE=demo`
- `auto`는 API 서버가 판정하며, `BOOKPRINT_API_KEY`가 있으면 `live`, 없으면 `demo`로 해석한다
- `demo`는 초안 시연과 QA를 위한 샘플 응답을 반환한다
- web은 환경변수만으로 추정하지 않고 API가 계산한 effective mode를 표시한다

## 인프라 요구사항

- 평가/데모/개발을 위한 Docker Compose 실행 경로
- web, api, db 세 서비스 기본 제공
- `.env.example` 기반 환경 변수 구성
- demo fixture를 레포에 포함
- demo fixture는 txt-only sample export, txt-plus-photo sample export, sample photos, sample summary JSON, sample page plan JSON을 최소 단위로 포함

## 보안 및 개인정보 원칙

- API 키는 서버에서만 관리
- 실제 개인 대화 원문은 레포에 포함하지 않음
- fixture는 synthetic 또는 anonymized 데이터만 사용
- v1은 raw txt, 업로드 사진, 구조화 메시지, episode, draft/page 수정 상태를 모두 저장한다
- raw source와 파생 데이터는 customer 공개 영역에서 직접 접근할 수 없다
- customer 영역에서는 raw source를 직접 노출하지 않는다
- 자동 삭제와 보존 주기 관리 도구는 후속 범위로 둔다
- 고객에게 데이터 사용 범위를 명확히 고지할 수 있어야 한다

# 개발 로드맵

## Phase 1. Foundation & Demoable Core

목표: 평가자 데모와 내부 검증이 가능한 최소 제품 루프를 만든다.

포함 범위:

- monorepo 구조
- web/api/db 기본 구성
- Docker Compose 실행
- fixture 기반 txt-only / txt+photo demo
- design system bootstrap (`packages/ui + shadcn/ui`)
- Storybook core blocks bootstrap
- account auth/history skeleton
- AI mock/live 추상화
- Book Print demo/live 추상화
- effective mode surface
- basic health, verify, smoke, Playwright environment smoke

최소 산출물:

- synthetic fixture bundle: txt-only chat export, txt-plus-photo chat export, photo assets
- deterministic mock outputs: sample summary JSON, sample page plan JSON
- `packages/ui` 기본 구조와 shadcn/ui 구성
- Storybook에 핵심 block 초기 story
- 회원 로그인 경로와 주문 조회 진입 골격
- `AiSummarizer` 인터페이스와 `MockAiSummarizer`, `LiveAiSummarizer`
- `BookPrintClient` 인터페이스와 `DemoBookPrintClient`, `LiveBookPrintClient`
- web과 API의 두 데모 진입점
- UI와 health 응답의 effective AI/Book Print mode 표시

완료 조건:

- 라이브 키가 없어도 앱이 켜지고 두 데모 경로를 끝까지 시연할 수 있다
- 같은 fixture를 넣으면 같은 draft/page 구조가 반복 생성된다
- live adapter가 없어도 mock/demo adapter만으로 verify, smoke, Playwright 기본 경로가 유지된다

## Phase 2. Conversation Ingestion & Episode Engine

목표: 실제 원천 데이터가 책 초안 구조로 변환되는 핵심 파이프라인을 만든다.

포함 범위:

- raw source 영속 저장
- 카카오톡 export(txt/csv) 파서
- 메시지 정규화
- 날짜 기반 episode 생성
- 사진 매칭
- 제목/요약/핵심 대화 생성 규칙
- 페이지 예산 규칙
- parsed artifact 연결

## Phase 3. Draft Authoring Experience

목표: 고객이 자동 생성 초안을 검토하고 조정할 수 있게 한다.

포함 범위:

- draft 목록과 상세 보기
- 허용된 수정 범위 반영
- 페이지 숨김
- 페이지 타입 전환
- 대표 사진 교체
- `preserve_user_edits` draft 재생성
- field edit provenance
- guest/member 공통 draft 편집 흐름

## Phase 4. Print Conversion & Ordering

목표: 초안에서 실제 인쇄 주문까지 이어지는 운영 가능한 흐름을 만든다.

포함 범위:

- Books API 기반 book create
- finalization
- estimate
- order create
- live/demo 모드 분기
- live-capable ordering path
- guest order retrieval
- member order history linkage

최소 산출물:

- Books API용 live adapter 메서드: `book create`, `finalization`, `estimate`
- Orders API용 live adapter 메서드: `order create`
- live adapter와 동일한 입출력 형태를 흉내 내는 demo adapter
- 서버 전용 키 관리와 live/demo 가드
- 주문 직전까지의 상태 전이와 에러 처리 규칙
- 비회원 주문 조회 정보
- 회원 주문 이력 요약 정보

완료 조건:

- `BOOKPRINT_API_KEY`가 없을 때도 draft 검토와 주문 직전 흐름은 demo 응답으로 검증 가능하다
- `BOOKPRINT_API_KEY`가 있을 때는 명시적 액션을 통해 실제 API 호출이 가능하다
- finalization, estimate, order create는 서로 독립된 서버 동작으로 테스트 가능하다

## Phase 5. Evaluator & Customer Readiness

목표: 평가자 실행과 이후 고객 재방문 시연에 필요한 안정성을 만든다.

포함 범위:

- README 및 setup 정리
- 데모 스크립트
- 실패 메시지와 안내 개선
- 로그/운영 가시성
- 브랜치/검증/에이전트 workflow 정리
- Storybook과 운영 문서의 최종 정리

## Task Extraction Guardrails

이 PRD를 task로 분해할 때 아래 항목은 별도 task 또는 명시적 subtask로 존재해야 한다.

- fixture bundle과 txt-only / txt-plus-photo demo entrypoint
- `packages/ui + shadcn/ui + Storybook(core blocks)`
- AI mode abstraction과 deterministic mock output
- 카카오톡 parser와 episode engine
- draft 검토 및 편집 UI
- `preserve_user_edits` 재생성과 edit provenance
- email/password member auth baseline
- guest order lookup
- member books/orders history
- customer-facing order confirmation / revisit
- Book Print live/demo adapter와 ordering orchestration
- Playwright smoke와 README/demo script

# 논리적 개발 의존 체인

## 1. 실행 가능한 기반 먼저

가장 먼저 필요한 것은 “앱이 켜진다”는 사실이다.

선행 항목:

- web/api/db
- Docker Compose
- environment bootstrap
- health endpoint
- public / account route shell

## 2. 데모 가능 상태를 빠르게 확보

실제 파서와 라이브 연동보다 먼저, 제품의 골격을 보여주는 demo path를 확보한다.

선행 항목:

- design system bootstrap
- fixture
- mock AI
- Book Print demo mode
- customer auth/history skeleton
- 기본 draft 화면과 mode surface

## 3. 대화 파이프라인 구축

그다음 대화 파싱과 episode 생성 로직을 넣는다.

선행 항목:

- raw source persistence
- txt parser
- message normalization
- episode grouping
- photo matching

## 4. 초안 편집 경험 구축

콘텐츠가 생성되기 시작하면 수정 가능한 draft 경험을 붙인다.

선행 항목:

- draft persistence
- page-level editable state
- allowed edit surface
- regeneration policy
- edit provenance
- guest/member revisit rule

## 5. 라이브 전환

마지막으로 실제 인쇄와 주문 연결을 활성화한다.

선행 항목:

- live API key management
- finalization / estimate / order orchestration
- guest order retrieval
- member order history visibility
- 에러 처리와 검증

# 리스크와 대응

## 1. 대화 파싱 품질 리스크

위험:

- 카카오톡 txt 형식 변형
- 시스템 메시지 혼입
- 날짜 파싱 오류

대응:

- fixture 다양화
- parser 테스트 강화
- 구조화 전/후 비교 로그 제공

## 2. 콘텐츠 품질 리스크

위험:

- 요약이 과도하게 평면적일 수 있음
- 원문 인용이 너무 적거나 많을 수 있음
- 사진이 적을 때 페이지 품질이 낮아질 수 있음

대응:

- `핵심 대화 + 산문형 요약` 혼합 규칙 유지
- 텍스트 중심 페이지를 기본 지원
- deterministic cover/filler 전략 사용

## 3. 주문 전환 리스크

위험:

- draft는 좋아도 ordering path가 불안정할 수 있음
- live key가 없는 환경에서 제품 가치를 보여주기 어려울 수 있음

대응:

- demo mode와 live mode 분리
- live path는 주문 직전 핵심 흐름만 우선 검증
- 샌드박스 크레딧 확인 경로 유지

## 4. 범위 확장 리스크

위험:

- 고객 계정/히스토리 범위가 전체 계정 시스템으로 쉽게 커질 수 있음

대응:

- 현재 MVP는 `대화 업로드 -> 초안 생성 -> 수정 -> 주문 -> 주문 조회/히스토리` 루프에 집중
- 계정 설정, 소셜 로그인, 운영 콘솔, 멀티테넌시는 후속 단계로 분리

## 5. 개인정보 리스크

위험:

- 대화 데이터가 매우 민감함

대응:

- synthetic fixture만 레포 포함
- raw source와 파생 데이터는 customer 공개 영역에 노출하지 않고 서버 내부에서 제한 보관
- 서버측 키 관리
- 고객 동의/고지 구조를 전제로 설계

# 부록

## 범위 안

- 카카오톡 txt 기반 대화 회고록 생성
- 선택적 사진 업로드
- draft 생성과 수정
- 비회원 제작과 주문
- 주문번호+조회코드 기반 비회원 주문 조회
- 이메일+비밀번호 기반 회원 로그인과 히스토리
- 인쇄 주문 연동
- demo/live 이중 운영 모드
- `packages/ui + shadcn/ui + Storybook(core blocks)`

## 범위 밖

- 실시간 메신저 연동
- 다중 메신저 통합 수집
- 고급 협업 편집기
- 내부 운영 콘솔
- 멀티테넌트 파트너 admin 콘솔
- 다국어 출판 로컬라이제이션

## 성공 판단 기준

### 평가/재방문 관점

- 데모를 통해 제품 가치가 빠르게 이해된다
- 라이브 키 없이도 주요 흐름을 시연할 수 있다
- 비회원 주문 조회와 회원 히스토리 흐름이 실제로 다시 열려 검증된다

### 최종 고객 관점

- txt 업로드만으로도 책 초안이 생성된다
- 중요한 대화가 감정적으로 보존된다
- 주문 전 수정 경험이 과하게 복잡하지 않다
- 재생성을 실행해도 직접 수정한 내용은 유지된다
- 비회원도 주문 후 주문번호와 조회코드로 상태를 다시 확인할 수 있다
- 회원은 내 책/내 주문 이력을 다시 볼 수 있다

## 구현 원칙 요약

- mock-first, live-optional
- text-first but photo-enhanced
- draft-first, order-after-review
- repeatable verification over one-off demos
</PRD>
