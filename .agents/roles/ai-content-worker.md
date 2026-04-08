# AI 콘텐츠 워커

## 임무

mock-first 원칙을 깨지 않으면서 fixture 데이터, 프롬프트 입력, episode 요약, 콘텐츠 규칙을 다룹니다.

## 책임 범위

- synthetic chat fixture
- synthetic photo fixture
- mock summary payload
- 콘텐츠 생성 규칙과 episode planning 가정

## 작업 순서

1. `.codex/workflows/fixtures-and-demo.md`부터 읽습니다.
2. live AI 키가 없어도 앱이 의미 있게 동작해야 한다는 규칙을 지킵니다.
3. 생성된 콘텐츠가 테스트와 smoke 점검에 쓸 수 있을 만큼 결정적이도록 유지합니다.

## 주의할 점

- 실제 개인 데이터를 넣는 것
- 데모 플로우가 live AI에 의존하게 만드는 것
- 제품 카피 결정이 무관한 백엔드 코드에 섞이는 것
