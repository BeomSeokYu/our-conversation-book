import { DraftCard } from "@our-conversation-book/ui";
import {
  DraftPageActions,
  DraftPageIntro,
  DraftRouteFrame,
  DraftStateCard,
} from "./_components/draft-review-shell";
import { resolveDraftRouteMockState } from "../../lib/draft-review-api";
import {
  fetchBookCreationJobSummaries,
  type BookCreationJobSummary,
} from "../../lib/book-creation-jobs-api";

export const dynamic = "force-dynamic";

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function phaseLabel(phase: BookCreationJobSummary["phase"]) {
  switch (phase) {
    case "parsing":
      return "대화 읽는 중";
    case "planning":
      return "페이지 구성 정리 중";
    case "creating_book":
      return "책 만들기 시작";
    case "uploading_photo":
      return "대표 사진 반영 중";
    case "building_cover":
      return "표지 준비 중";
    case "building_pages":
      return "안쪽 페이지 만드는 중";
    case "finalizing":
      return "주문 전 확인 준비 중";
    case "ready":
      return "책 준비 완료";
    case "failed":
      return "다시 확인 필요";
    default:
      return "처리 중";
  }
}

function jobEyebrow(job: BookCreationJobSummary) {
  if (job.status === "ready" && job.canOrder === false) {
    return "더 많은 대화 필요";
  }

  if (job.status === "ready") {
    return "주문 전 확인 가능";
  }

  if (job.status === "failed") {
    return "다시 확인 필요";
  }

  return "책 만드는 중";
}

export default async function DraftListPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string | string[] }>;
}) {
  const { state } = await searchParams;
  const mockState = resolveDraftRouteMockState(state);

  if (mockState === "error") {
    throw new Error("book creation job list fetch failed");
  }

  const jobs =
    mockState === "empty"
      ? []
      : (await fetchBookCreationJobSummaries()).items;
  const processingCount = jobs.filter((job) => job.status === "processing").length;
  const readyCount = jobs.filter(
    (job) => job.status === "ready" && job.canOrder !== false,
  ).length;
  const needsMoreCount = jobs.filter(
    (job) => job.status === "ready" && job.canOrder === false,
  ).length;
  const failedCount = jobs.filter((job) => job.status === "failed").length;

  return (
    <DraftRouteFrame active="list">
      <DraftPageIntro
        eyebrow="Book creation"
        title="책 만들기 상태"
        description="업로드한 대화와 사진으로 만든 책의 진행 상태를 한곳에서 확인합니다. 책이 완성되면 바로 주문 전 확인으로 이어갈 수 있습니다."
        badgeLabel={
          mockState !== "ready"
            ? `state: ${mockState}`
            : jobs.length > 0
              ? `${processingCount}권 만드는 중`
              : "새 책 만들기"
        }
        metrics={[
          {
            label: "진행 중",
            value: processingCount,
            detail: "대화와 사진을 바탕으로 책을 만들고 있는 항목",
          },
          {
            label: "주문 전 확인 가능",
            value: readyCount,
            detail: "만들기가 끝나 예상 금액을 확인할 수 있는 항목",
          },
          {
            label: "더 많은 대화 필요",
            value: needsMoreCount,
            detail: "최소 페이지 수를 아직 채우지 못한 항목",
          },
          {
            label: "다시 확인 필요",
            value: failedCount,
            detail: "잠시 후 다시 열어 보거나 새로 시작할 항목",
          },
        ]}
        actions={
          <DraftPageActions
            primaryHref="/upload"
            primaryLabel="새 책 만들기"
            secondaryHref="/orders/lookup"
            secondaryLabel="주문 조회"
          />
        }
      />

      {jobs.length === 0 ? (
        <DraftStateCard
          tone="empty"
          title="아직 진행 중인 책이 없습니다"
          description="대화 파일과 사진을 올리면 백엔드가 바로 책 만들기를 시작하고, 이 화면에서 진행 상태를 보여줍니다."
          actions={
            <>
              <DraftPageActions
                primaryHref="/upload"
                primaryLabel="책 만들기 시작"
                secondaryHref="/"
                secondaryLabel="홈으로 이동"
              />
            </>
          }
        />
      ) : (
        <section
          aria-labelledby="draft-list-grid"
          className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3"
        >
          <h2 id="draft-list-grid" className="sr-only">
            책 만들기 상태 목록 카드
          </h2>
          {jobs.map((job) => (
            <DraftCard
              key={job.jobId}
              eyebrow={jobEyebrow(job)}
              title={job.title}
              summary={`${job.summary} · ${
                job.canOrder === false && job.minimumPageCount
                  ? `${job.pageCount ?? 0}/${job.minimumPageCount}페이지`
                  : phaseLabel(job.phase)
              }`}
              status={job.status === "ready" && job.canOrder !== false ? "ready" : "draft"}
              updatedAt={formatTimestamp(job.updatedAt)}
              coverLabel={job.title}
              metrics={[
                {
                  label: "현재 단계",
                  value:
                    job.canOrder === false ? "대화 더 모으기" : phaseLabel(job.phase),
                },
                {
                  label: job.canOrder === false ? "페이지 현황" : "진행률",
                  value:
                    job.canOrder === false && job.minimumPageCount
                      ? `${job.pageCount ?? 0}/${job.minimumPageCount}페이지`
                      : `${job.progress}%`,
                },
              ]}
              primaryAction={{
                label:
                  job.status === "ready" && job.canOrder !== false
                    ? "주문 전 확인"
                    : "진행 상태 보기",
                href:
                  job.status === "ready" && job.canOrder !== false
                    ? `/order/preflight?job=${job.jobId}`
                    : `/drafts/${job.jobId}`,
              }}
              secondaryAction={{
                label: "새 책 만들기",
                href: "/upload",
                variant: "secondary",
              }}
            />
          ))}
        </section>
      )}
    </DraftRouteFrame>
  );
}
