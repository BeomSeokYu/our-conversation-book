"use client";

import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  BookCreationWorkflowStepper,
} from "@our-conversation-book/ui";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  readLatestUploadSelection,
  storeLatestUploadSelection,
  type LatestUploadSelection,
} from "../../../../lib/assembly-upload-storage";
import { createBookCreationJob } from "../../../../lib/book-creation-jobs-api";
import { fetchKakaoUploadPreview } from "../../../../lib/kakao-upload-preview-api";
import {
  buildBookCreationPreviewFromSelection,
  buildUploadPreviewDraft,
} from "../../../../lib/upload-preview-draft";
import { DraftStateCard } from "../../../drafts/_components/draft-review-shell";
import {
  DraftPagePlanWorkspace,
  readPagePlanOverrideForDraft,
} from "../../../drafts/_components/draft-page-plan-workspace";

export function PageReviewClient() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selection, setSelection] = useState<LatestUploadSelection | null>(() =>
    readLatestUploadSelection(),
  );
  const previewDraft = selection ? buildUploadPreviewDraft(selection) : null;

  useEffect(() => {
    if (!selection?.txtFileName || !selection.txtContent) {
      return;
    }

    if (selection.validation) {
      return;
    }

    const currentSelection = selection;
    const fileName = selection.txtFileName;
    const content = selection.txtContent;

    let cancelled = false;

    async function loadPreview() {
      setIsLoadingPreview(true);
      setErrorMessage(null);

      try {
        const preview = await fetchKakaoUploadPreview({
          fileName,
          content,
        });

        if (cancelled) {
          return;
        }

        const nextSelection: LatestUploadSelection = {
          ...currentSelection,
          plannerImplementation: preview.implementation,
          product: preview.product,
          txtPreview:
            preview.assemblyDraft.txtPreview ??
            currentSelection.txtPreview,
          parsedFormat: preview.parsed.format,
          participantNames: preview.parsed.participantNames,
          messageCount: preview.parsed.messageCount,
          suggestedCoverTitle: preview.assemblyDraft.suggestedCoverTitle,
          suggestedDateRange: preview.assemblyDraft.suggestedDateRange,
          suggestedHeroPhotoLabel: preview.assemblyDraft.suggestedHeroPhotoLabel,
          suggestedContentTemplate:
            preview.assemblyDraft.suggestedContentTemplate,
          suggestedContentDate: preview.assemblyDraft.suggestedContentDate,
          suggestedContentTitle: preview.assemblyDraft.suggestedContentTitle,
          suggestedContentBody: preview.assemblyDraft.suggestedContentBody,
          episodesPreview: preview.assemblyDraft.episodesPreview,
          contentPlan: preview.assemblyDraft.contentPlan,
          pagePlan: preview.assemblyDraft.pagePlan,
          validation: preview.validation,
          suggestedFinalizationNote:
            preview.assemblyDraft.suggestedFinalizationNote,
        };

        setSelection(nextSelection);
        storeLatestUploadSelection(nextSelection);
      } catch (error) {
        if (cancelled) {
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "페이지 확인 정보를 불러오지 못했습니다.",
        );
      } finally {
        if (!cancelled) {
          setIsLoadingPreview(false);
        }
      }
    }

    void loadPreview();

    return () => {
      cancelled = true;
    };
  }, [selection]);

  async function handleCreateBook() {
    if (!selection?.txtFileName || !selection.txtContent) {
      setErrorMessage("먼저 업로드 화면에서 대화 파일을 다시 선택해 주세요.");
      return;
    }

    if (!selection.validation?.canStartBookCreation) {
      setErrorMessage(
        selection.validation?.message ??
          "현재 업로드한 대화로는 책 만들기를 시작할 수 없습니다.",
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const pagePlanOverride = previewDraft
        ? readPagePlanOverrideForDraft(previewDraft.id)
        : null;
      const job = await createBookCreationJob({
        fileName: selection.txtFileName,
        content: selection.txtContent,
        format: selection.parsedFormat ?? undefined,
        preview: buildBookCreationPreviewFromSelection(selection),
        pagePlanOverride: pagePlanOverride ?? undefined,
        photoAssets: selection.photoAssets,
        primaryPhotoName: selection.primaryPhotoName,
        primaryPhotoMimeType: selection.primaryPhotoMimeType,
        primaryPhotoBytesBase64: selection.primaryPhotoBytesBase64,
      });

      router.push(`/drafts/${job.jobId}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "책 만들기 요청에 실패했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!selection || !previewDraft) {
    return (
      <DraftStateCard
        tone="empty"
        title="확인할 페이지 구성이 없습니다"
        description="먼저 업로드 화면에서 대화와 사진을 선택한 뒤 페이지 확인 단계로 넘어와 주세요."
        actions={
          <Button asChild>
            <Link href="/upload">업로드로 돌아가기</Link>
          </Button>
        }
      />
    );
  }

  if (isLoadingPreview) {
    return (
      <section className="space-y-8">
        <BookCreationWorkflowStepper currentStep={2} />
        <Card className="overflow-hidden border border-[rgba(193,198,215,0.24)] bg-white shadow-[0_20px_60px_-36px_rgba(15,23,42,0.18)]">
          <CardHeader className="gap-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="secondary">초안 준비 중</Badge>
              <p className="text-sm font-medium text-[color:var(--ui-color-muted)]">
                페이지 확인 단계
              </p>
            </div>
            <div className="space-y-2">
              <CardTitle className="text-2xl tracking-[-0.03em] sm:text-3xl">
                대화책 초안을 정리하고 있습니다
              </CardTitle>
              <CardDescription className="max-w-2xl text-sm leading-7 text-[color:var(--ui-color-muted)]">
                업로드한 대화를 읽고 제목, 본문, 사진 배치, 페이지 흐름을 정리하는 중입니다.
                AI 연결이 가능하면 AI로, 그렇지 않으면 자동 추천으로 페이지 초안을 준비합니다.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 p-5 pt-0 sm:grid-cols-3 sm:p-6 sm:pt-0">
            {[
              {
                label: "1",
                title: "대화 읽기",
                body: "날짜별 장면과 화자 흐름을 정리합니다.",
              },
              {
                label: "2",
                title: "페이지 초안 만들기",
                body: "긴 본문, 대표 장면, 갤러리 구성을 나눕니다.",
              },
              {
                label: "3",
                title: "편집 화면 준비",
                body: "바로 수정할 수 있도록 페이지별 미리보기를 만듭니다.",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[1.25rem] border border-[rgba(193,198,215,0.24)] bg-[rgba(248,250,252,0.92)] px-4 py-4"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-primary)]">
                  Step {item.label}
                </p>
                <p className="mt-2 text-base font-semibold text-[color:var(--ui-color-foreground)]">
                  {item.title}
                </p>
                <p className="mt-1 text-sm leading-6 text-[color:var(--ui-color-muted)]">
                  {item.body}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <BookCreationWorkflowStepper currentStep={2} />
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Badge
            variant={
              selection.plannerImplementation === "live" ? "success" : "secondary"
            }
          >
            {selection.plannerImplementation === "live"
              ? "AI가 정리한 초안"
              : "자동 추천 초안"}
          </Badge>
          <p className="text-sm text-[color:var(--ui-color-muted)]">
            {selection.plannerImplementation === "live"
              ? "대화책 본문과 페이지 흐름을 AI가 정리했습니다."
              : "AI 연결 없이 기본 규칙으로 페이지 초안을 정리했습니다."}
          </p>
        </div>
      </div>

      {errorMessage ? (
        <p
          className="rounded-[1.25rem] border border-[rgba(192,57,43,0.2)] bg-[rgba(192,57,43,0.08)] px-4 py-3 text-sm text-[#9f2f21]"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      <DraftPagePlanWorkspace draft={previewDraft} uploadSelection={selection} />

      <div className="flex flex-col items-center gap-4 border-t border-[rgba(193,198,215,0.18)] pt-6">
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="secondary">
            <Link href="/upload">업로드로 돌아가기</Link>
          </Button>
          <Button onClick={() => void handleCreateBook()} disabled={isSubmitting}>
            {isSubmitting ? "대화책 생성 중..." : "대화책 생성 시작"}
          </Button>
        </div>
        <p className="text-sm text-[color:var(--ui-color-muted)]">
          다음 단계에서는 cover, photos, contents, finalization 순서로 실제 책 조립이 진행됩니다.
        </p>
      </div>
    </section>
  );
}
