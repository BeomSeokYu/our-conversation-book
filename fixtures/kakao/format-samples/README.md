# Kakao Export Format Samples

이 디렉터리는 실제 개인정보가 아닌 synthetic 데이터로 만든 카카오톡 내보내기 형식 참고 샘플입니다.

목적:
- parser 구현 시 macOS 내보내기 `csv` 형식과 Windows 내보내기 `txt` 형식을 비교하기
- 멀티라인 메시지, `사진`, `파일:` 같은 특수 케이스를 확인하기
- 실제 개인 데이터를 레포에 넣지 않고도 포맷 차이를 재현하기

포함 파일:
- `macos-export.csv`
- `windows-export.txt`
- `macos-export-24p.csv`
- `windows-export-24p.txt`

24페이지 예시:
- `*-24p.*` 샘플은 현재 `book-creation-job` page plan 규칙 기준으로 22개의 날짜별 episode를 가지도록 만들었습니다.
- 현재 구현은 `pagePlan = content(episode 수) + divider(짝수 index episode마다 1개) + publish(1개)` 구조라,
  22 episode면 `22 content + 11 divider + 1 publish = 34`로 계산됩니다.
- 즉 이 샘플은 "최소 24페이지를 여유 있게 넘길 수 있는 synthetic 대화"를 재현하려는 목적입니다.
- 최근 버전의 `*-24p.*` 샘플은 하루당 메시지 밀도도 더 높여, 실제 사용자 대화처럼 짧은 핑퐁, 긴 문장, `사진`, `파일:` 패턴이 함께 섞이도록 보강했습니다.

주의:
- 이 샘플은 parser 참고용이며 현재 demo fixture index에 직접 연결되지는 않습니다.
- 실제 macOS CSV는 UTF-8 BOM 이나 quoted multiline field 를 가질 수 있고,
  실제 Windows TXT는 CRLF 를 포함할 수 있습니다.
- 구현에서는 line ending 과 인코딩 차이를 normalize 해서 처리하는 것을 전제로 합니다.
