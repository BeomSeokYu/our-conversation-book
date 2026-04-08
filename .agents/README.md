# 에이전트 역할

이 파일들은 각 역할이 어디까지 책임지고 어디서 멈춰야 하는지를 정의합니다.

아래 문서와 함께 읽으세요.

- `AGENTS.md`
- `docs/agent-workflow.md`
- `.taskmaster/tasks/tasks.json`

## 역할 목록

- `ops-worker.md`: 하네스, 검증, task 완료 가드
- `frontend-worker.md`: 웹 UI, 상호작용 흐름, 화면 구성
- `backend-worker.md`: API, 스키마, 파싱, 서비스 연동
- `ai-content-worker.md`: fixture, 프롬프트/데이터 가공, episode 콘텐츠 규칙
- `qa-worker.md`: smoke, Playwright, verify 범위, 회귀 점검
- `docs-worker.md`: README, 데모 스크립트, 평가자 설명 흐름
