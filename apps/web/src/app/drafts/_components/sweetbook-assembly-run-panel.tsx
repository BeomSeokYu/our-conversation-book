"use client";

import { Button } from "@our-conversation-book/ui";
import { useEffect, useState } from "react";
import { readLatestUploadSelection } from "../../../lib/assembly-upload-storage";
import {
  appendAssemblyContent,
  createAssemblyBook,
  readLatestAssemblyRun,
  storeLatestAssemblyRun,
  upsertAssemblyCover,
  uploadAssemblyPhoto,
  type LatestAssemblyRun,
} from "../../../lib/sweetbook-ordering-api";

type ContentTemplateValue =
  | "diary-cover-photo"
  | "diary-gallery"
  | "diary-long-text";

type UploadPagePlanItem =
  | {
      kind: "divider";
      chapterNum: string;
      seasonTitle: string;
      year: string;
      estimatedPageCount: number;
    }
  | {
      kind: "content";
      suggestedContentTemplate: ContentTemplateValue;
      contentDate: string;
      contentTitle: string;
      contentBody: string;
      estimatedPageCount: number;
    }
  | {
      kind: "publish";
      title: string;
      publishDate: string;
      author: string;
      hashtags: string;
      publisher: string;
      estimatedPageCount: number;
    };

type SweetBookAssemblyRunPanelProps = {
  draftId: string;
  bookSpecUid: string;
  theme: string;
  coverTemplateUid: string;
  dividerTemplateUid: string;
  publishTemplateUid: string;
  pageMin: number;
  coverTitle: string;
  dateRange: string;
  contentTemplate: {
    value: string;
    templateUid: string;
    label: string;
  };
  contentTemplateOptions: Array<{
    value: string;
    templateUid: string;
    label: string;
  }>;
  pageRule: string;
};

type UploadSelectionSummary = {
  txtFileName: string | null;
  primaryPhotoName: string | null;
  photoCount: number;
  primaryPhotoMimeType: string | null;
  primaryPhotoBytesBase64: string | null;
  participantNames?: string[];
  episodesPreview?: Array<{
    episodeDate: string;
    title: string;
    body: string;
    messageCount: number;
    estimatedPageCount: number;
  }>;
  pagePlan?: UploadPagePlanItem[];
};

function buildContentParameters(input: {
  contentTemplate: {
    value: string;
    templateUid: string;
    label: string;
  };
  coverTitle: string;
  uploadedFileName: string;
  contentDate: string;
  contentTitle: string;
  contentBody: string;
}): Record<string, string | string[]> {
  if (input.contentTemplate.value === "diary-gallery") {
    return {
      date: input.contentDate,
      collagePhotos: [input.uploadedFileName, input.uploadedFileName],
    };
  }

  if (input.contentTemplate.value === "diary-long-text") {
    return {
      date: input.contentDate,
      title: input.contentTitle,
      diaryText: input.contentBody,
    };
  }

  return {
    photo1: input.uploadedFileName,
    date: input.contentDate,
    title: input.contentTitle || input.coverTitle,
    diaryText: input.contentBody,
  };
}

function normalizeContentTemplateValue(value: string): ContentTemplateValue {
  if (
    value === "diary-cover-photo" ||
    value === "diary-gallery" ||
    value === "diary-long-text"
  ) {
    return value;
  }

  return "diary-cover-photo";
}

function resolveContentTemplateOption(
  options: SweetBookAssemblyRunPanelProps["contentTemplateOptions"],
  fallback: SweetBookAssemblyRunPanelProps["contentTemplate"],
  value: ContentTemplateValue,
) {
  return options.find((option) => option.value === value) ?? fallback;
}

async function executePagePlanItem(input: {
  planItem: UploadPagePlanItem;
  contentTemplate: SweetBookAssemblyRunPanelProps["contentTemplate"];
  contentTemplateOptions: SweetBookAssemblyRunPanelProps["contentTemplateOptions"];
  dividerTemplateUid: string;
  publishTemplateUid: string;
  bookUid: string;
  bookSpecUid: string;
  theme: string;
  coverTitle: string;
  uploadedFileName: string;
  author: string;
}) {
  if (input.planItem.kind === "divider") {
    return appendAssemblyContent({
      bookUid: input.bookUid,
      bookSpecUid: input.bookSpecUid,
      theme: input.theme,
      templateUid: input.dividerTemplateUid,
      templateKind: "divider",
      breakBefore: "page",
      parameters: {
        chapterNum: input.planItem.chapterNum,
        seasonTitle: input.planItem.seasonTitle,
        year: input.planItem.year,
      },
    });
  }

  if (input.planItem.kind === "publish") {
    return appendAssemblyContent({
      bookUid: input.bookUid,
      bookSpecUid: input.bookSpecUid,
      theme: input.theme,
      templateUid: input.publishTemplateUid,
      templateKind: "publish",
      breakBefore: "page",
      parameters: {
        photo: input.uploadedFileName,
        title: input.planItem.title,
        publishDate: input.planItem.publishDate,
        author: input.planItem.author || input.author,
        hashtags: input.planItem.hashtags,
        publisher: input.planItem.publisher,
      },
    });
  }

  const templateValue = normalizeContentTemplateValue(
    input.planItem.suggestedContentTemplate,
  );
  const template = resolveContentTemplateOption(
    input.contentTemplateOptions,
    input.contentTemplate,
    templateValue,
  );

  return appendAssemblyContent({
    bookUid: input.bookUid,
    bookSpecUid: input.bookSpecUid,
    theme: input.theme,
    templateUid: template.templateUid,
    templateKind: "content",
    breakBefore: "page",
    parameters: buildContentParameters({
      contentTemplate: template,
      coverTitle: input.coverTitle,
      uploadedFileName: input.uploadedFileName,
      contentDate: input.planItem.contentDate,
      contentTitle: input.planItem.contentTitle,
      contentBody: input.planItem.contentBody,
    }),
  });
}

export function SweetBookAssemblyRunPanel({
  draftId,
  bookSpecUid,
  theme,
  coverTemplateUid,
  dividerTemplateUid,
  publishTemplateUid,
  pageMin,
  coverTitle,
  dateRange,
  contentTemplate,
  contentTemplateOptions,
  pageRule,
}: SweetBookAssemblyRunPanelProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<LatestAssemblyRun | null>(null);
  const [uploadSelectionSummary, setUploadSelectionSummary] =
    useState<UploadSelectionSummary | null>(null);

  useEffect(() => {
    const latestRun = readLatestAssemblyRun();
    const uploadSelection = readLatestUploadSelection();

    if (latestRun?.draftId === draftId) {
      setResult(latestRun);
    }

    if (uploadSelection) {
      setUploadSelectionSummary({
        txtFileName: uploadSelection.txtFileName,
        primaryPhotoName: uploadSelection.primaryPhotoName,
        photoCount: uploadSelection.photoCount,
        primaryPhotoMimeType: uploadSelection.primaryPhotoMimeType,
        primaryPhotoBytesBase64: uploadSelection.primaryPhotoBytesBase64,
        participantNames: uploadSelection.participantNames,
        episodesPreview: uploadSelection.episodesPreview,
        pagePlan: uploadSelection.pagePlan,
      });
    }
  }, [draftId]);

  async function handleRun() {
    if (!uploadSelectionSummary?.primaryPhotoBytesBase64) {
      setErrorMessage(
        "현재 Diary B 연결 확인에는 대표 사진 1장이 필요합니다. /upload에서 사진을 1장 이상 선택해 주세요.",
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const created = await createAssemblyBook({
        draftId,
        title: coverTitle,
        bookSpecUid,
      });
      const uploaded = await uploadAssemblyPhoto({
        bookUid: created.book.bookUid,
        originalName:
          uploadSelectionSummary?.primaryPhotoName ?? `${draftId}-assembly.png`,
        mimeType: uploadSelectionSummary?.primaryPhotoMimeType ?? "image/png",
        bytesBase64: uploadSelectionSummary.primaryPhotoBytesBase64,
      });

      await upsertAssemblyCover({
        bookUid: created.book.bookUid,
        bookSpecUid,
        theme,
        templateUid: coverTemplateUid,
        parameters: {
          frontPhoto: uploaded.photo.fileName,
          backPhoto: uploaded.photo.fileName,
          dateRange,
          spineTitle: coverTitle,
        },
      });

      const pagePlan =
        uploadSelectionSummary?.pagePlan?.length &&
        uploadSelectionSummary.pagePlan.length > 0
          ? uploadSelectionSummary.pagePlan
          : [
              {
                kind: "content" as const,
                suggestedContentTemplate: normalizeContentTemplateValue(
                  contentTemplate.value,
                ),
                contentDate: "4.07",
                contentTitle: coverTitle,
                contentBody:
                  "현재 책 만들기 화면 기준으로 만든 기본 테스트 페이지입니다.",
                estimatedPageCount: 1,
              },
            ];

      let lastContentResponse: Awaited<
        ReturnType<typeof appendAssemblyContent>
      > | null = null;

      for (const planItem of pagePlan) {
        lastContentResponse = await executePagePlanItem({
          planItem,
          contentTemplate,
          contentTemplateOptions,
          dividerTemplateUid,
          publishTemplateUid,
          bookUid: created.book.bookUid,
          bookSpecUid,
          theme,
          coverTitle,
          uploadedFileName: uploaded.photo.fileName,
          author:
            uploadSelectionSummary?.participantNames?.join(" · ") ||
            "우리의 대화책",
        });
      }

      const repeatableContentItems = pagePlan.filter(
        (item): item is Extract<UploadPagePlanItem, { kind: "content" }> =>
          item.kind === "content",
      );
      let repeatIndex = 0;

      while (
        repeatableContentItems.length > 0 &&
        (lastContentResponse?.content.pageCount ?? 0) < pageMin
      ) {
        const planItem =
          repeatableContentItems[repeatIndex % repeatableContentItems.length];

        if (!planItem) {
          break;
        }

        lastContentResponse = await executePagePlanItem({
          planItem,
          contentTemplate,
          contentTemplateOptions,
          dividerTemplateUid,
          publishTemplateUid,
          bookUid: created.book.bookUid,
          bookSpecUid,
          theme,
          coverTitle,
          uploadedFileName: uploaded.photo.fileName,
          author:
            uploadSelectionSummary?.participantNames?.join(" · ") ||
            "우리의 대화책",
        });
        repeatIndex += 1;
      }

      if (!lastContentResponse) {
        throw new Error("페이지 구성이 비어 있어 책 내용을 만들 수 없습니다.");
      }

      const latestRun: LatestAssemblyRun = {
        draftId,
        mode: lastContentResponse.bookPrintMode,
        bookUid: created.book.bookUid,
        bookSpecUid,
        uploadedFileName: uploaded.photo.fileName,
        coverTemplateUid,
        contentTemplateUid: lastContentResponse.content.templateUid,
        pageCount: lastContentResponse.content.pageCount,
        pageNum: lastContentResponse.content.pageNum,
        pageSide: lastContentResponse.content.pageSide,
        executedAt: new Date().toISOString(),
      };

      storeLatestAssemblyRun(latestRun);
      setResult(latestRun);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "SweetBook 연결 확인에 실패했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 rounded-[1.5rem] border border-[rgba(30,42,40,0.08)] bg-white/75 p-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
          Connection check
        </p>
        <h3 className="text-lg font-semibold text-[color:var(--foreground)]">
          책 만들기 연결 확인
        </h3>
        <p className="text-sm leading-6 text-[color:var(--muted)]">
          현재 책 정보 기준으로 `createBook`, `uploadPhoto`, `cover`,
          `contents`를 실제 backend 호출로 순차 실행합니다. finalization은
          페이지 규칙 ({pageRule})을 맞춘 뒤 다음 단계에서 이어집니다.
        </p>
        <p className="text-sm leading-6 text-[color:var(--muted)]">
          업로드 입력 연결:{" "}
          {uploadSelectionSummary?.txtFileName
            ? `${uploadSelectionSummary.txtFileName} / 대표 사진 ${
                uploadSelectionSummary.primaryPhotoName ?? "없음"
              } / 총 ${uploadSelectionSummary.photoCount}장`
            : "아직 /upload 에서 선택한 입력이 없어 기본 이미지를 사용합니다."}
        </p>
        {uploadSelectionSummary?.pagePlan?.length ? (
          <p className="text-sm leading-6 text-[color:var(--muted)]">
            divider / content / publish를 포함한 페이지 구성{" "}
            {uploadSelectionSummary.pagePlan.length}개를 먼저 실행하고, 부족한
            페이지는 content를 반복해 보충합니다.
          </p>
        ) : null}
        {uploadSelectionSummary?.episodesPreview?.length ? (
          <div className="rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/85 px-4 py-3 text-sm leading-6 text-[color:var(--foreground)]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
              장면 preview
            </p>
            <ul className="mt-2 space-y-1">
              {uploadSelectionSummary.episodesPreview
                .slice(0, 2)
                .map((episode) => (
                  <li key={episode.episodeDate}>
                    {episode.episodeDate} · {episode.title} ·{" "}
                    메시지 {episode.messageCount}개
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={handleRun}
          disabled={isSubmitting || !uploadSelectionSummary?.primaryPhotoBytesBase64}
        >
          {isSubmitting ? "확인 중..." : "연결 확인 시작"}
        </Button>
      </div>

      {errorMessage ? (
        <p
          className="rounded-[1rem] border border-[rgba(192,57,43,0.2)] bg-[rgba(192,57,43,0.08)] px-4 py-3 text-sm text-[#9f2f21]"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      {result ? (
        <div className="space-y-2 rounded-[1rem] border border-[rgba(30,42,40,0.08)] bg-white/90 px-4 py-4 text-sm leading-6 text-[color:var(--foreground)]">
          <p>bookPrint mode: {result.mode.effective}</p>
          <p>bookUid: {result.bookUid}</p>
          <p>bookSpecUid: {result.bookSpecUid}</p>
          <p>uploaded photo: {result.uploadedFileName}</p>
          <p>cover template: {result.coverTemplateUid}</p>
          <p>content template: {result.contentTemplateUid}</p>
          <p>
            last content page: {result.pageNum} / {result.pageSide} / pageCount{" "}
            {result.pageCount}
          </p>
          <p>executedAt: {result.executedAt}</p>
        </div>
      ) : null}
    </div>
  );
}
