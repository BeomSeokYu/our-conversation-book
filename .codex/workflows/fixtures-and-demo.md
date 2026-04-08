# Fixture 와 데모 워크플로우

## 이런 때 사용

- txt-only 데모 플로우를 만들거나 수정할 때
- txt-plus-photo 데모 플로우를 만들거나 수정할 때
- fixture 품질이 평가자의 첫 실행 경험에 직접 영향을 줄 때

## 순서

1. Task Master에서 활성 작업을 확인합니다.
2. fixture 데이터는 전부 synthetic 또는 anonymized로 유지합니다.
3. fixture 자산을 추가하거나 수정합니다.
4. live AI 키가 없어도 `AI_MODE=auto`에서 앱이 계속 동작하는지 확인합니다.
5. `pnpm verify`를 실행합니다.
6. `pnpm smoke`를 실행합니다.

## 완료 기준

- fixture가 레포에 들어와 있음
- 두 데모 모드에 모두 진입 가능함
- live AI 없이도 런타임이 유지됨
