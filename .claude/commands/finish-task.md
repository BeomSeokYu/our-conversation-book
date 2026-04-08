# 작업 마무리

작업을 마무리할 때는 아래 순서를 따릅니다.

1. `pnpm verify`
2. 빠른 로컬 런타임 점검이 필요하면 `pnpm smoke`
3. 런타임, Docker, 환경 연결 변경이 있으면 `pnpm smoke:compose`
4. 필요하면 `pnpm test:playwright`
5. `pnpm task:verify -- <TASK_ID>`
6. `pnpm task:done -- <TASK_ID>`
7. 변경 요약과 남은 리스크를 정리
