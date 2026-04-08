import { GenerationStatus } from "@our-conversation-book/ui";
import { DraftRouteFrame } from "../_components/draft-review-shell";

export default function DraftDetailLoading() {
  return (
    <DraftRouteFrame active="detail">
      <GenerationStatus
        workflowStep={3}
        eyebrow="책 만들기"
        title="책을 만드는 준비를 하고 있습니다"
        description="업로드 결과와 생성 상태를 연결하는 동안 잠시만 기다려 주세요."
        status="processing"
        phaseLabel="생성 화면 준비 중"
        progress={10}
        steps={[
          { label: "업로드 확인", tone: "success" },
          { label: "책 상태 연결", tone: "muted" },
          { label: "생성 화면 준비", tone: "muted" },
        ]}
        metrics={[
          {
            label: "현재 단계",
            value: "업로드 직후 상태 확인",
          },
        ]}
      />
    </DraftRouteFrame>
  );
}
