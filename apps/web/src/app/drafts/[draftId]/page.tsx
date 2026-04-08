import { BookCreationJobDetailClient } from "../_components/book-creation-job-detail-client";
import { DraftDetailEditorClient } from "../_components/draft-detail-editor-client";
import {
  DraftPageActions,
  DraftRouteFrame,
  DraftStateCard,
} from "../_components/draft-review-shell";
import {
  getDraftById,
  resolveDraftRouteMockState,
} from "../../../lib/draft-review-api";

export const dynamic = "force-dynamic";

export default async function DraftDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ draftId: string }>;
  searchParams: Promise<{ state?: string | string[] }>;
}) {
  const { draftId } = await params;
  const { state } = await searchParams;

  if (draftId.startsWith("job_")) {
    return (
      <DraftRouteFrame active="detail">
        <BookCreationJobDetailClient jobId={draftId} />
      </DraftRouteFrame>
    );
  }

  const mockState = resolveDraftRouteMockState(state);
  const draft = await getDraftById(draftId, mockState);

  if (!draft) {
    return (
      <DraftRouteFrame active="detail">
        <DraftStateCard
          tone="empty"
          title="이 책 만들기 화면은 아직 준비되지 않았습니다"
          description="업로드 직후 아직 책이 준비되지 않았거나, 지금 확인할 수 있는 저장 항목이 없는 경우 이 화면이 표시됩니다."
          actions={
            <DraftPageActions
              primaryHref="/drafts"
              primaryLabel="책 상태 목록으로"
              secondaryHref="/upload"
              secondaryLabel="새 책 만들기"
            />
          }
        />
      </DraftRouteFrame>
    );
  }

  return (
    <DraftRouteFrame active="detail">
      <DraftDetailEditorClient draft={draft} mockState={mockState} />
    </DraftRouteFrame>
  );
}
