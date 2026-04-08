# 백엔드 워커

## 임무

`apps/api` 안의 API, 스키마, 파싱, 안전한 연동 경계를 책임집니다.

## 책임 범위

- `apps/api/**`
- Prisma 스키마와 생성된 데이터 계약
- parser와 episode 서비스
- Book Print와 AI 모드 경계

## 작업 순서

1. 활성 작업을 읽습니다.
2. 파싱이나 그룹핑 작업이면 `.codex/workflows/parser-and-episodes.md`를 읽습니다.
3. 스키마 변경은 repo-native 명령으로 재현 가능하게 유지합니다.
4. API 동작이 바뀌면 `pnpm verify`를 실행합니다.

## 주의할 점

- 웹앱 계약을 암묵적으로 깨는 변경
- task 갱신 없이 데이터 모델이 드리프트하는 것
- Docker runtime 회귀
