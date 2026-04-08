"use client";

import Link from "next/link";
import {
  GenerationStatus,
} from "@our-conversation-book/ui";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  fetchBookCreationJob,
  type BookCreationJobRecord,
} from "../../../lib/book-creation-jobs-api";
import { DraftStateCard } from "./draft-review-shell";

function phaseLabel(phase: BookCreationJobRecord["phase"]) {
  switch (phase) {
    case "parsing":
      return "대화 정리 중";
    case "planning":
      return "페이지 구성 정리 중";
    case "creating_book":
      return "SweetBook 책 생성 시작";
    case "uploading_photo":
      return "표지 사진 준비 중";
    case "building_cover":
      return "표지 준비 중";
    case "building_pages":
      return "내지 구성 중";
    case "finalizing":
      return "출력용 파일 확정 중";
    case "ready":
      return "책 만들기 완료";
    case "failed":
      return "책 만들기 실패";
    default:
      return "처리 중";
  }
}

export function BookCreationJobDetailClient({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [job, setJob] = useState<BookCreationJobRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let intervalId: number | null = null;

    async function load() {
      try {
        const nextJob = await fetchBookCreationJob(jobId);

        if (cancelled) {
          return;
        }

        setJob(nextJob);
        setErrorMessage(null);

        if (nextJob.status !== "processing" && intervalId) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "책 만들기 상태를 불러오지 못했습니다.",
        );
      }
    }

    void load();
    intervalId = window.setInterval(() => {
      void load();
    }, 2000);

    return () => {
      cancelled = true;

      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [jobId]);

  useEffect(() => {
    if (job?.status === "ready" && job.result?.canOrder) {
      router.replace(`/order/preflight?job=${job.jobId}`);
    }
  }, [job, router]);

  if (errorMessage) {
    return (
      <DraftStateCard
        tone="error"
        title="책 만들기 상태를 불러오지 못했습니다"
        description={errorMessage}
      />
    );
  }

  if (!job) {
    return (
      <GenerationStatus
        workflowStep={3}
        eyebrow="책 만들기"
        title="책을 만드는 준비를 하고 있습니다"
        description="업로드 결과와 생성 상태를 연결하는 동안 잠시만 기다려 주세요."
        status="processing"
        phaseLabel="책 상태 불러오는 중"
        progress={12}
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
    );
  }

  if (job.status === "processing") {
    return (
      <GenerationStatus
        workflowStep={3}
        eyebrow="책 만들기"
        title="책을 만드는 중입니다"
        description="업로드한 txt/csv를 바탕으로 책을 만들고 있습니다."
        status="processing"
        phaseLabel={phaseLabel(job.phase)}
        progress={job.progress}
        summary={`${job.input.fileName} · 메시지 ${job.preview.parsed.messageCount}개 · 페이지 구성 ${job.preview.assemblyDraft.pagePlan.length}개`}
        steps={[
          { label: "대화 읽기", tone: "success" },
          {
            label: "페이지 계획 생성",
            tone:
              job.phase === "planning" || job.phase === "parsing"
                ? "success"
                : "muted",
          },
          {
            label: "책 만들기",
            tone:
              job.phase === "creating_book" ||
                job.phase === "uploading_photo" ||
                job.phase === "building_cover" ||
                job.phase === "building_pages" ||
                job.phase === "finalizing"
                ? "success"
                : "muted",
          },
        ]}
        metrics={[
          {
            label: "화자",
            value: job.preview.parsed.participantNames.join(" · ") || "미정",
          },
          {
            label: "책 제목",
            value: job.preview.assemblyDraft.suggestedCoverTitle,
          },
          {
            label: "현재 단계",
            value: phaseLabel(job.phase),
          },
        ]}
      />
    );
  }

  if (job.status === "failed") {
    return (
      <DraftStateCard
        tone="error"
        title="책 만들기가 중단되었습니다"
        description={
          job.errorMessage ??
          "백엔드에서 SweetBook 책을 만드는 중 문제가 발생했습니다."
        }
      />
    );
  }

  if (job.result && !job.result.canOrder) {
    return (
      <DraftStateCard
        tone="empty"
        title="아직 주문 전 확인으로 넘어갈 수 없습니다"
        description={`현재 ${job.result.pageCount}페이지까지 준비되었습니다. 이 판형은 최소 ${job.result.minimumPageCount}페이지가 필요해서, 지금은 ${job.result.missingPageCount}페이지가 더 필요합니다.`}
        actions={
          <Link
            href="/upload"
            className="inline-flex items-center justify-center rounded-[var(--ui-radius-pill)] bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] px-5 py-2.5 text-sm font-semibold text-white"
          >
            대화 더 업로드하기
          </Link>
        }
      />
    );
  }

  return null;
}
