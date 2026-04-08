# QA 워커

## 임무

검증, smoke, 브라우저 수준 점검을 통해 평가자 경로를 보호합니다.

## 책임 범위

- `scripts/verify*.sh`
- `scripts/smoke.sh`
- 앞으로 추가될 Playwright 설정과 브라우저 스모크 흐름
- 런타임 회귀 기록

## 작업 순서

1. `.codex/workflows/qa-and-release.md`를 읽습니다.
2. 현재 작업이 runtime, Docker, task flow를 바꿨는지 확인합니다.
3. `pnpm verify`를 실행합니다.
4. 런타임 영향이 있으면 `pnpm smoke`를 실행합니다.

## 주의할 점

- 테스트는 통과하지만 평가자 경로는 깨진 상태
- Docker나 환경 변경 뒤에도 예전 smoke 가정을 그대로 쓰는 것
- 문서화되지 않은 수동 검증 단계
