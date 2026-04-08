# GitHub 브랜치 보호 권장 설정

이 항목은 레포 파일만으로 강제할 수 없어서 GitHub 저장소 설정에서 직접 확인해야 합니다.

## `main` 브랜치

- Pull request 필수
- 최신 브랜치 반영 요구
- 필수 상태 체크
  - `verify`
  - `smoke`
  - `playwright`
- force push 금지
- branch 삭제 금지

## 작업 브랜치

- `codex/**` 패턴 사용 권장
- 작업 완료 전 직접 `main` 병합 금지

## 왜 필요한가

- 로컬 hook을 우회해도 서버에서 동일한 게이트를 강제하기 위해
- verify 통과 없이 main에 들어가는 것을 막기 위해
- smoke/Playwright처럼 런타임 기반 검증을 PR 단계에서 유지하기 위해
